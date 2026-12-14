# Lesson 5.4: Save the checkpoint

**Outcome:** Save the verified section as a Git checkpoint whose contents you can account for.

**Starting materials:** The refined section in the local preview and the uncommitted changes in Source Control.

## Practical steps

1. Open the **Source Control** panel. Select each changed file in turn and read its diff.
2. For each file, write why it changed. If a file changed that you cannot explain, ask Claude what it changed there and why before going further.
3. Open the project's `README.md` and find the checks it documents, such as a lint or test command. Run each one in an integrated terminal and read the result.
4. If a check fails, read the first error. Fix it with a scoped instruction to Claude, then run the check again.
5. Look at the section once more in the preview at desktop width and at phone width.
6. Commit the changes with a message that describes the section, such as "Build hero section from selected design".
7. Run `git log --oneline -1` and copy the commit identifier.
8. List anything that is still not right or not finished. These are the outstanding issues.

## Self-check

- [ ] You can give a reason for every file in the checkpoint.
- [ ] The documented checks ran, and you know the result of each.
- [ ] Source Control shows no changed files after the commit.
- [ ] Outstanding issues are written down, or you wrote "None".

## What to record

Fill in **Changed files and outstanding issues**, then answer the two questions below. Give the commit identifier for the checkpoint that contains the verified version.

This is the module's practical checkpoint. Read the whole record once more, then select **Submit answers**. Your checkpoint and changed files are carried into Module 6.
