# Lesson 4.4: Test the prompt

**Outcome:** Write a scoped build prompt, have Claude plan before editing, and correct the plan until it matches the design.

**Starting materials:** Your project paths, applicable instructions and design reference from Lessons 4.1 to 4.3, and Claude Code running in the practice project.

## Worked example

An example prompt for a hero section:

"Inspect the hero at [actual path] using [design and copy references]. On mobile, keep the heading, introduction and CTA together above the photograph. Identify reusable styles, affected files and verification checks. Flag inaccessible references. Stop after the plan."

Each part does a job. "Inspect the hero at [actual path]" names the outcome and where it lives. The references tell Claude what to build from. The mobile sentence is a detail to preserve. "Identify reusable styles, affected files and verification checks" sets the scope and the checks. "Stop after the plan" keeps Claude from editing before you have read its plan.

Replace each pair of square brackets with a real path from your record before you send a prompt like this.

## Practical steps

1. Write your prompt in a text file or note first. Include five things: the outcome, the references, the scope, the details to preserve and the verification checks.
2. Use the real paths from your record. Do not leave a placeholder in the prompt.
3. End the prompt with an instruction to inspect and plan before editing, such as "Stop after the plan."
4. Send the prompt to Claude Code. Read the whole plan before replying.
5. Compare the plan with your design reference and applicable instructions. Mark what Claude understood correctly and what it misunderstood or left out.
6. Correct each misunderstanding with a specific reply, such as "The CTA goes above the photograph on mobile, not below it. Update the plan." Ask for the revised plan, still without editing.
7. When the plan matches the design, update your written prompt so it includes your corrections. This is your checked prompt. Do not ask Claude to build yet; that is Module 5.
8. Check **Source Control** in VS Code. It should list no changed files.

## Self-check

- [ ] The prompt names the outcome, references, scope, details to preserve and verification checks.
- [ ] Every path in the prompt is real and opens.
- [ ] Claude's final plan matches your design reference and mobile notes.
- [ ] Source Control shows no changed files.

## What to record

Paste your **Checked prompt** below as you would send it, then answer the question about what Claude understood correctly and what you clarified.

This is the module's practical checkpoint. Read the whole record once more, then select **Submit answers**. Your checked prompt, design reference and project paths are carried into Module 5.
