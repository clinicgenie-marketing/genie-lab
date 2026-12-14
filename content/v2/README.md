# Intern onboarding, Version 2: lesson content

The Version 2 course: 11 modules of four lessons each, 44 lessons, self-paced. The agreed reference is `INTERN_ONBOARDING_V2.md`; its module headings and lesson IDs are final. Language is UK English. Version 1 (`content/curriculum.json` and `content/lessons/`) is kept unchanged beside it as an archive.

## What is here

| File | Purpose |
|---|---|
| `curriculum.json` | The modules in order: title, outcome, the four lessons, the fields of the module's practical record and what each module carries forward from earlier ones |
| `lessons/lesson-X.Y.md` | One Markdown file per lesson |
| `images/` | Each module's photograph in two crops, with `CREDITS.md` recording where each came from and its licence |

Both are edited as text and built into the platform by `npm run generate` (which `npm run dev` and `npm run build` run first). The build stops with the lesson and line number when something does not fit, so a mistake never reaches a learner.

## A lesson file

```markdown
# Lesson 2.3: Map the pages and journey

**Outcome:** One sentence.

**Starting materials:** What the learner needs open.

## Worked example
Optional. Use it where the specification supplies one.

## Practical steps
1. One numbered list: what to open, the action, how to check.

## Self-check
- [ ] Things the learner can observe in the browser or the project.

## What to record
Which parts of the module record to fill in. Practical lessons only.

## Follow-up request
Optional. Shown closed until the learner opens it (Lesson 11.4).
```

The headings must appear in that order. A reading-only lesson (`"kind": "reading"` in `curriculum.json`) has no "What to record" and ends with **Mark as read**. Name **Submit answers** only in a module's last lesson, its practical checkpoint.

## The module record

Each module has one record, built up across its lessons and submitted once in its last lesson. In `curriculum.json`:

- `record.title` is what the record is called, and `record.outcome_label` an optional label for the submitted outcome.
- `record.fields` lists the entries. Each has an `id`, the `lesson` it is filled in, the `label` the learner sees (a self-review question is written out in full), optional `help`, `kind` (`short` or `long`) and `required`.
- `carry_forward` shows submitted answers from an earlier module at the top of a lesson: the `lesson` to show them in, `from_module`, the field `fields` and a `note` saying what they are for.

## Module images

Each module can have an `image` in `curriculum.json`: a 4:3 `thumb` shown on the module's card in the module list and a 16:9 `cover` shown on the module's page, both files in `images/`, with `alt` text, a `credit`, the `source` page and its `licence`. A module without an `image` simply shows none. `npm run generate` checks the files, reads their size so pages reserve the space, and copies them to `public/v2/images/` (generated, not committed). To replace one, follow the steps in `images/CREDITS.md`.

## Changing content once learners have started

- Rewording a lesson, a label or help text is safe. A submitted record keeps the question wording the learner saw.
- Do not change or reuse a field `id`, a lesson `id` or a module number: saved drafts and submissions are stored against them. To replace a question, add a new field with a new `id`.
- A required field added to a module only affects learners who have not yet submitted that module.
- A course with different modules is a new curriculum version: add `content/v3/` rather than rewriting this folder, so Version 2 records stay readable.
