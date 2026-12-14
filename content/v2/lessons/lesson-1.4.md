# Lesson 1.4: Make one verified change

**Outcome:** Change one heading, check it in the browser and in Git, and save a checkpoint you can account for.

**Starting materials:** The practice project running, with no changed files in Source Control, and your answer from Lesson 1.3.

## Practical steps

1. In the local preview, choose a second heading on the homepage: any heading other than the hero heading. Note its current wording exactly.
2. Decide the new wording. Keep the meaning and change the words, for example "Our treatments" to "Treatments we offer".
3. Give Claude one scoped instruction. Type: "On the homepage, change the heading [current wording] to [new wording]. Change only that heading. Tell me which file you changed." Replace the brackets with your wording.
4. Look at the local preview at desktop width. Check that the new wording appears exactly as you wrote it and that the hero heading is unchanged.
5. Narrow the browser window to the width of a phone. Check the heading's wording again, and check that it wraps without being cut off.
6. Open the **Source Control** panel and select the changed file. This shows the Git diff: removed lines in red, added lines in green. Check that the heading is the only change.
7. Save a checkpoint. In Source Control, type a message that describes the change, such as "Change treatments heading", and select **Commit**. A checkpoint is a Git commit: a saved version you can return to.
8. Open a third integrated terminal and run `git log --oneline -1`. The short code at the start of the line is the commit identifier. Then run `git show --stat` to list the files in the checkpoint.

If the diff shows a change you did not ask for, do not commit it. Ask Claude what it is and why it was made, then decide whether it belongs.

## Self-check

- [ ] The new wording is correct at desktop width and at phone width.
- [ ] The Git diff shows only the change you asked for, or you can explain every other line.
- [ ] `git show --stat` lists only files you can account for.
- [ ] Source Control shows no changed files after the commit.

## What to record

Answer the three questions below. Write what you saw, including anything unexpected. "Nothing unexpected" is a valid answer when it is true.

This is the module's practical checkpoint. Read the whole record once more, then select **Submit answers**. Module 2 opens as soon as your answers are submitted.
