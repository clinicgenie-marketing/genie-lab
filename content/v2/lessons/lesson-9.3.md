# Lesson 9.3: Reproduce and fix an issue

**Outcome:** Reproduce one issue from written steps, have it corrected, and verify the fix by repeating exactly the same steps.

**Starting materials:** A failure from your manual review in Lesson 9.2. If your review found none, use a practice issue supplied with the project: its instruction pack says where they are listed, or ask your supervisor for one.

## Practical steps

1. Choose one issue. Write the conditions: the page, the browser width and any test data already entered.
2. Write the steps that make the issue appear, one action per step.
3. Write the expected result: what should happen.
4. Follow your steps exactly and write the actual result: what did happen. If the issue does not appear, your steps are incomplete. Correct them until it appears every time.
5. Give Claude the conditions, steps, expected result and actual result. Ask: "Inspect this issue and tell me the cause. Do not change anything yet."
6. Read the explanation. If it accounts for what you saw, tell Claude to correct the issue and to list the files it changed.
7. Rerun exactly the same steps under the same conditions. Write what you observe now. This is the outcome.
8. Rerun your checklist from Lesson 9.1 to check that the correction did not break the successful path.
9. Read the diff, then commit with a message that names the issue.

## Self-check

- [ ] The issue appeared every time you followed your written steps, before the fix.
- [ ] After the fix you reran the same steps, not a shorter version.
- [ ] The successful path still works.

## What to record

Fill in the four parts of your QA record below: the **steps**, with their conditions, the **expected result**, the **actual result** before the fix, and the **outcome** when you reran the same steps after the fix.
