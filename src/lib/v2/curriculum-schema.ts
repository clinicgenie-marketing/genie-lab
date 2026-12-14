import { z } from "zod";

const LessonId = z.string().regex(/^\d+\.\d+$/);
export const FIELD_ID = /^[a-z][a-z0-9-]{0,39}$/;

/** An image file in content/v2/images, such as "images/module-01-thumb.webp". */
const ImageFile = z.string().regex(/^images\/[a-z0-9][a-z0-9-]*\.(webp|jpg|jpeg|png)$/);

/** The shape of content/v2/curriculum.json that the platform relies on. */
export const V2CurriculumSchema = z.object({
  curriculum_version: z.literal("v2"),
  title: z.string().min(1),
  modules: z
    .array(
      z.object({
        module: z.number().int().min(1),
        title: z.string().min(1),
        outcome: z.string().min(1),
        /** One photograph in two crops: a thumbnail for the module list and a wider image for the module's page. */
        image: z
          .object({
            thumb: ImageFile,
            cover: ImageFile,
            /** What the photograph shows, for people who cannot see it. */
            alt: z.string().min(1).max(200),
            /** Who to credit, such as "Photo by Sarah Pflug from Burst". */
            credit: z.string().min(1).max(120),
            /** The page the photograph was downloaded from. */
            source: z.string().regex(/^https:\/\/\S+$/),
            licence: z.string().min(1).max(80),
          })
          .optional(),
        record: z.object({
          title: z.string().min(1),
          outcome_label: z.string().min(1).optional(),
          fields: z
            .array(
              z.object({
                id: z.string().regex(FIELD_ID),
                lesson: LessonId,
                label: z.string().min(1).max(400),
                help: z.string().min(1).max(600).optional(),
                kind: z.enum(["short", "long"]),
                required: z.boolean().default(true),
              }),
            )
            .min(1),
        }),
        carry_forward: z
          .array(z.object({ lesson: LessonId, from_module: z.number().int().min(1), fields: z.array(z.string().regex(FIELD_ID)).min(1), note: z.string().min(1) }))
          .default([]),
        lessons: z
          .array(z.object({ id: LessonId, order: z.number().int().min(1), title: z.string().min(1), file: z.string().min(1), kind: z.enum(["reading", "practical"]) }))
          .min(1),
      }),
    )
    .min(1),
});

export type V2Curriculum = z.infer<typeof V2CurriculumSchema>;
