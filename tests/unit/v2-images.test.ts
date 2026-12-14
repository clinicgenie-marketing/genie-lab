import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { buildV2Model, imageSize } from "../../scripts/build-content.ts";

/** Tiny files in each format the content build accepts, to check it reads their size from the header. */
const FILES: [string, string, number, number][] = [
  ["JPEG", "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAFAAcDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCrRRRXuln/2Q==", 7, 5],
  ["progressive JPEG", "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wgARCAAGAAsDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAH/xAAVAQEBAAAAAAAAAAAAAAAAAAADBf/aAAwDAQACEAMQAAABoCN//8QAFBABAAAAAAAAAAAAAAAAAAAAEP/aAAgBAQABBQI//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAEP/aAAgBAQAGPwI//8QAFBABAAAAAAAAAAAAAAAAAAAAEP/aAAgBAQABPyE//9oADAMBAAIAAwAAABAP/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPxB//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPxB//8QAFBABAAAAAAAAAAAAAAAAAAAAEP/aAAgBAQABPxA//9k=", 11, 6],
  ["WebP (lossy)", "UklGRjAAAABXRUJQVlA4ICQAAABwAQCdASoHAAUAAsBMJaACdAFAAAD+3hJ/8EF+IP1Bqfz4AAA=", 7, 5],
  ["WebP (lossless)", "UklGRh4AAABXRUJQVlA4TBEAAAAvBgABAAdQreIVuf+BiOh/AAA=", 7, 5],
  ["WebP (with transparency)", "UklGRlQAAABXRUJQVlA4WAoAAAAQAAAACAAAAwAAQUxQSAoAAAABB1DAiAhERP8DVlA4ICQAAABwAQCdASoJAAQAAsBMJaACdAFAAAD+3hJ/8EF+IP1Bqfz4AAA=", 9, 4],
  ["PNG", "iVBORw0KGgoAAAANSUhEUgAAAAcAAAAFCAIAAAAG+GGPAAAAFElEQVR4nGOsiDrBgAGYMIWoIgoArzwBpCOhan0AAAAASUVORK5CYII=", 7, 5],
];

describe("module images in the content build", () => {
  const content = join(process.cwd(), "content/v2");
  const copies: string[] = [];
  /** A throwaway copy of content/v2 that a test can break. */
  const copy = () => {
    const dir = mkdtempSync(join(tmpdir(), "genie-v2-content-"));
    cpSync(content, dir, { recursive: true });
    copies.push(dir);
    return dir;
  };
  afterAll(() => copies.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

  it.each(FILES)("reads the pixel size of a %s file", (_name, base64, width, height) => {
    expect(imageSize(Buffer.from(base64, "base64"))).toEqual({ width, height });
  });

  it("does not take other files for images", () => {
    expect(imageSize(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10'/>"))).toBeNull();
    expect(imageSize(Buffer.alloc(0))).toBeNull();
  });

  it("records each image's size and an address that changes when the file does", () => {
    const dir = copy();
    const before = buildV2Model(dir).modules[0]!.image!;
    expect(before.thumb).toMatchObject({ width: 640, height: 480 });
    expect(before.cover).toMatchObject({ width: 1600, height: 900 });
    // Replace Module 1's cover with Module 2's file: same name, different picture.
    writeFileSync(join(dir, "images/module-01-cover.webp"), readFileSync(join(dir, "images/module-02-cover.webp")));
    const after = buildV2Model(dir).modules[0]!.image!;
    expect(after.cover.src.split("?")[0]).toBe(before.cover.src.split("?")[0]);
    expect(after.cover.src).not.toBe(before.cover.src);
    expect(after.thumb.src).toBe(before.thumb.src);
  });

  it("stops the build when an image is missing, too small or not an image", () => {
    const missing = copy();
    rmSync(join(missing, "images/module-03-thumb.webp"));
    expect(() => buildV2Model(missing)).toThrow('Module 3: the thumbnail image "images/module-03-thumb.webp" is missing');

    const small = copy();
    writeFileSync(join(small, "images/module-04-cover.webp"), readFileSync(join(small, "images/module-04-thumb.webp")));
    expect(() => buildV2Model(small)).toThrow('Module 4: the cover image "images/module-04-cover.webp" is 640px wide; it needs at least 1200px');

    const text = copy();
    writeFileSync(join(text, "images/module-05-thumb.webp"), "not an image");
    expect(() => buildV2Model(text)).toThrow('Module 5: the thumbnail image "images/module-05-thumb.webp" is not a WebP, PNG or JPEG file');
  });

  it("builds a module without an image, which then shows none", () => {
    const dir = copy();
    const curriculum = JSON.parse(readFileSync(join(dir, "curriculum.json"), "utf8"));
    delete curriculum.modules[5].image;
    writeFileSync(join(dir, "curriculum.json"), JSON.stringify(curriculum));
    const model = buildV2Model(dir);
    expect(model.modules[5]!.image).toBeUndefined();
    expect(model.modules.filter((m) => m.image)).toHaveLength(10);
  });
});
