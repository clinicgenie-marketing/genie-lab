# Lesson 1.1: See the workflow once

**Outcome:** Follow one change from the initial request to the changed files, and identify where the instruction came from.

**Starting materials:** Nothing to open yet. This lesson is a demonstration to read. You start work on the practice project in Lesson 1.2.

## Worked example

The practice project is a website for Saffron Wellness Clinic. Here is one small change to it, followed from start to finish.

1. **The request.** The clinic manager writes: "Our hours have changed. The line under the main heading on the homepage needs updating."
2. **The reference.** The manager attaches the approved wording: "Open every day, 8am to 8pm". The words to use come from this attachment.
3. **The prompt.** The developer types this into Claude Code: "Inspect the homepage hero. Find where the line under the main heading comes from. Change it to exactly: Open every day, 8am to 8pm. Change nothing else. Tell me which files you changed."
4. **The browser result.** The developer opens the local preview. The new line appears under the main heading. They narrow the browser window to the width of a phone and check that the line still reads correctly there.
5. **The changed files.** Claude reports one changed file, the homepage content file. The developer opens the Git diff, which shows every line that changed. It shows one line removed and one line added in that file, and nothing else.

Where did the instruction come from? The request came from the clinic manager. The exact wording came from the attachment. The developer added only the limits: which part of the page to inspect, "change nothing else", and "tell me which files you changed". Claude chose none of the words.

## Practical steps

1. Read the worked example above from the request to the changed files.
2. Find the sentence in the prompt that carries the new wording. Check it against the reference, word for word.
3. Find the two sentences in the prompt that limit what Claude may change and what Claude must report.
4. Find the two places where the developer checked the result for themselves: the browser, at two widths, and the Git diff.
5. Select **Mark as read** at the end of this page.

## Self-check

- [ ] You can name the five stages in order: request, reference, prompt, browser result, changed files.
- [ ] You can say who supplied the new wording, and where the developer found it.
- [ ] You can say how the developer knew that only one line had changed.
