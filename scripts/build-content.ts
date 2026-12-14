/**
 * Parses the locked package in content/ into the typed content model and writes it to
 * src/generated/content.json. Fails on any lesson structure the parser does not recognise.
 * A lesson whose file is missing is kept in the programme as unavailable ("Coming soon").
 *
 * Run with: node scripts/build-content.ts
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CurriculumSchema } from "../src/lib/content/curriculum-schema.ts";
import { parseLesson } from "../src/lib/content/parse.ts";
import type { ContentModel, Lesson } from "../src/lib/content/model.ts";
import { parseKnowledgeCheck } from "../src/lib/knowledge-checks.ts";
import { V2CurriculumSchema } from "../src/lib/v2/curriculum-schema.ts";
import type { V2ImageFile, V2Lesson, V2Model, V2Module } from "../src/lib/v2/model.ts";
import { parseV2Lesson } from "../src/lib/v2/parse.ts";

export function lessonSlug(id: string): string {
  return id.replace(".", "-");
}

/** Builds the model from a content folder holding curriculum.json and the lesson files it lists. */
export function buildContentModel(contentDir: string): ContentModel {
  const curriculum = CurriculumSchema.parse(JSON.parse(readFileSync(join(contentDir, "curriculum.json"), "utf8")));
  const lessons: Record<string, Lesson> = {};
  const seen = new Set<string>();

  const days = [...curriculum.units]
    .sort((a, b) => a.day - b.day)
    .map((unit) => {
      const lessonSummaries = [...unit.lessons]
        .sort((a, b) => a.order - b.order)
        .map((ref) => {
          if (seen.has(ref.id)) throw new Error(`curriculum.json lists Lesson ${ref.id} twice`);
          seen.add(ref.id);
          const meta = { id: ref.id, slug: lessonSlug(ref.id), title: ref.title, day: unit.day, order: ref.order, estimatedMinutes: ref.estimated_minutes };
          const path = join(contentDir, ref.file);
          if (!existsSync(path)) return { ...meta, available: false, objectiveItems: [], requiredMaterials: [] };
          const lesson = parseLesson(readFileSync(path, "utf8"), meta);
          if (lesson.title !== ref.title) throw new Error(`Lesson ${ref.id}: the file's title "${lesson.title}" differs from curriculum.json "${ref.title}"`);
          lessons[ref.id] = lesson;
          return { ...meta, available: true, objectiveItems: lesson.objective.items, requiredMaterials: lesson.requiredMaterials };
        });
      return { n: unit.day, title: unit.title, estimatedMinutes: unit.estimated_minutes, lessons: lessonSummaries };
    });

  days.forEach((d, i) => {
    if (d.n !== i + 1) throw new Error(`curriculum.json has Day ${d.n} where Day ${i + 1} was expected`);
  });

  validateKnowledgeChecks(join(contentDir, "knowledge-checks"), new Set(seen));
  return { platform: { name: curriculum.platform_name, description: curriculum.platform_description }, days, lessons };
}

/** Fails the build on any malformed multiple-choice check, so a bad file never reaches an intern. */
export function validateKnowledgeChecks(dir: string, lessonIds: Set<string>): number {
  if (!existsSync(dir)) return 0;
  let count = 0;
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".json")) continue;
    const m = /^lesson-(\d+\.\d+)\.json$/.exec(name);
    if (!m) throw new Error(`knowledge-checks/${name}: expected a name like lesson-4.2.json`);
    if (!lessonIds.has(m[1]!)) throw new Error(`knowledge-checks/${name}: no Lesson ${m[1]} in curriculum.json`);
    try {
      parseKnowledgeCheck(JSON.parse(readFileSync(join(dir, name), "utf8")), m[1]!);
    } catch (e) {
      throw new Error(`knowledge-checks/${name}: ${(e as Error).message}`);
    }
    count++;
  }
  return count;
}

/**
 * Builds the Version 2 model from a folder holding curriculum.json and the lesson files it
 * lists. Fails when modules, lessons, record fields or carry-forward rules do not agree.
 */
/** Where module images are served from. scripts/build-content.ts copies them into public/ at this path. */
export const V2_IMAGE_BASE = "/v2/images";

/** Pixel size of a WebP, PNG or JPEG file, read from its header. */
export function imageSize(file: Buffer): { width: number; height: number } | null {
  if (file.length > 30 && file.toString("ascii", 0, 4) === "RIFF" && file.toString("ascii", 8, 12) === "WEBP") {
    const kind = file.toString("ascii", 12, 16);
    if (kind === "VP8 ") return { width: file.readUInt16LE(26) & 0x3fff, height: file.readUInt16LE(28) & 0x3fff };
    if (kind === "VP8L") {
      const bits = file.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    if (kind === "VP8X") return { width: file.readUIntLE(24, 3) + 1, height: file.readUIntLE(27, 3) + 1 };
    return null;
  }
  if (file.length > 24 && file.readUInt32BE(0) === 0x89504e47) return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
  if (file.length > 4 && file.readUInt16BE(0) === 0xffd8) {
    let at = 2;
    while (at + 9 < file.length && file[at] === 0xff) {
      const marker = file[at + 1]!;
      // Start-of-frame markers carry the size; C4, C8 and CC are other tables.
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return { width: file.readUInt16BE(at + 7), height: file.readUInt16BE(at + 5) };
      at += 2 + file.readUInt16BE(at + 2);
    }
  }
  return null;
}

export function buildV2Model(contentDir: string): V2Model {
  const curriculum = V2CurriculumSchema.parse(JSON.parse(readFileSync(join(contentDir, "curriculum.json"), "utf8")));
  const lessons: Record<string, V2Lesson> = {};
  const seen = new Set<string>();
  const fail = (message: string): never => {
    throw new Error(`v2/curriculum.json: ${message}`);
  };

  const modules: V2Module[] = [...curriculum.modules]
    .sort((a, b) => a.module - b.module)
    .map((m, index) => {
      if (m.module !== index + 1) fail(`Module ${m.module} where Module ${index + 1} was expected`);
      const summaries = [...m.lessons]
        .sort((a, b) => a.order - b.order)
        .map((ref, i) => {
          if (seen.has(ref.id)) fail(`Lesson ${ref.id} is listed twice`);
          seen.add(ref.id);
          if (ref.id !== `${m.module}.${i + 1}` || ref.order !== i + 1) fail(`Lesson ${ref.id} is not lesson ${i + 1} of Module ${m.module}`);
          const meta = { id: ref.id, slug: lessonSlug(ref.id), module: m.module, order: ref.order, kind: ref.kind };
          const path = join(contentDir, ref.file);
          if (!existsSync(path)) return { ...meta, title: ref.title, available: false };
          const lesson = parseV2Lesson(readFileSync(path, "utf8"), meta);
          if (lesson.title !== ref.title) fail(`Lesson ${ref.id}: the file's title "${lesson.title}" differs from "${ref.title}"`);
          lessons[ref.id] = lesson;
          return { ...meta, title: ref.title, available: true };
        });

      const fieldIds = new Set<string>();
      for (const f of m.record.fields) {
        if (fieldIds.has(f.id)) fail(`Module ${m.module} has two record fields called "${f.id}"`);
        fieldIds.add(f.id);
        const owner = summaries.find((l) => l.id === f.lesson);
        if (!owner) fail(`record field "${f.id}" names Lesson ${f.lesson}, which is not in Module ${m.module}`);
        else if (owner.kind !== "practical") fail(`record field "${f.id}" belongs to Lesson ${f.lesson}, which is reading-only`);
      }
      for (const l of summaries) {
        if (l.kind === "practical" && !m.record.fields.some((f) => f.lesson === l.id)) fail(`Lesson ${l.id} is practical but has nothing to record`);
      }
      const checkpoint = summaries[summaries.length - 1]!;
      if (checkpoint.kind !== "practical") fail(`Module ${m.module} must end with a practical lesson, where its answers are submitted`);

      // The module's photograph. The address carries a fingerprint of the file, so a replaced image is fetched afresh.
      const imageFile = (path: string, role: string, minWidth: number): V2ImageFile => {
        const full = join(contentDir, path);
        if (!existsSync(full)) fail(`Module ${m.module}: the ${role} image "${path}" is missing from content/v2`);
        const bytes = readFileSync(full);
        const size = imageSize(bytes);
        if (!size) return fail(`Module ${m.module}: the ${role} image "${path}" is not a WebP, PNG or JPEG file`);
        if (size.width < minWidth) fail(`Module ${m.module}: the ${role} image "${path}" is ${size.width}px wide; it needs at least ${minWidth}px`);
        return { src: `${V2_IMAGE_BASE}/${basename(path)}?v=${createHash("sha256").update(bytes).digest("hex").slice(0, 8)}`, ...size };
      };
      const image = m.image
        ? { thumb: imageFile(m.image.thumb, "thumbnail", 480), cover: imageFile(m.image.cover, "cover", 1200), alt: m.image.alt, credit: m.image.credit, source: m.image.source, licence: m.image.licence }
        : undefined;

      return {
        n: m.module,
        title: m.title,
        outcome: m.outcome,
        ...(image ? { image } : {}),
        recordTitle: m.record.title,
        outcomeLabel: m.record.outcome_label ?? null,
        checkpoint: checkpoint.id,
        fields: m.record.fields.map((f) => ({ id: f.id, lesson: f.lesson, label: f.label, help: f.help ?? null, kind: f.kind, required: f.required })),
        carry: m.carry_forward.map((c) => ({ lesson: c.lesson, fromModule: c.from_module, fields: c.fields, note: c.note })),
        lessons: summaries,
      };
    });

  for (const m of modules) {
    for (const c of m.carry) {
      if (!m.lessons.some((l) => l.id === c.lesson)) fail(`Module ${m.n} carries values into Lesson ${c.lesson}, which is not one of its lessons`);
      const source = modules.find((x) => x.n === c.fromModule);
      if (!source || source.n >= m.n) fail(`Lesson ${c.lesson} carries values from Module ${c.fromModule}, which is not an earlier module`);
      else for (const id of c.fields) if (!source.fields.some((f) => f.id === id)) fail(`Lesson ${c.lesson} carries "${id}", which Module ${source.n} does not record`);
    }
  }

  return { version: "v2", title: curriculum.title, modules, lessons };
}

function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const model = buildContentModel(join(root, "content"));
  const out = join(root, "src/generated");
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "content.json"), JSON.stringify(model));
  const available = model.days.flatMap((d) => d.lessons).filter((l) => l.available).length;
  const total = model.days.flatMap((d) => d.lessons).length;
  console.log(`Content model written to src/generated/content.json: ${model.days.length} days, ${available} of ${total} lessons available.`);

  const v2 = buildV2Model(join(root, "content/v2"));
  writeFileSync(join(out, "content-v2.json"), JSON.stringify(v2));
  // Module images are served from public/, rebuilt here from content/v2/images each time.
  const served = join(root, "public", V2_IMAGE_BASE);
  rmSync(served, { recursive: true, force: true });
  const images = v2.modules.flatMap((m) => (m.image ? [m.image.thumb, m.image.cover] : [])).map((i) => basename(i.src.split("?")[0]!));
  if (images.length) mkdirSync(served, { recursive: true });
  for (const name of new Set(images)) copyFileSync(join(root, "content/v2/images", name), join(served, name));

  const v2Lessons = v2.modules.flatMap((m) => m.lessons);
  console.log(`Version 2 module images copied to public${V2_IMAGE_BASE}: ${new Set(images).size} files for ${v2.modules.filter((m) => m.image).length} of ${v2.modules.length} modules.`);
  console.log(`Version 2 model written to src/generated/content-v2.json: ${v2.modules.length} modules, ${v2Lessons.filter((l) => l.available).length} of ${v2Lessons.length} lessons available.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
