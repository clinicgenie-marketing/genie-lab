# Lesson 10.1: Identify the version

**Outcome:** Decide exactly which version of the practice website goes to practice staging, and what it needs to run there.

**Starting materials:** Your issue and its outcome from Module 9, shown on this page, the practice project, and the practice staging instructions supplied with the course. If you have not been given staging instructions, ask your supervisor before Lesson 10.3.

## Practical steps

Staging is a private copy of a website on a server, where people review a version before it is published. In this course you use only the practice staging environment your course setup provides.

1. Run `git status` in an integrated terminal. It should report nothing to commit. If it lists changes, review and commit them, or ask your supervisor about anything you cannot explain.
2. Run `git log --oneline -5`. Find the checkpoint that contains your Module 9 fix, shown under "Carried forward" on this page. Copy its commit identifier. This is the version to stage.
3. List the open issues: anything from your earlier records that is still outstanding in this version.
4. Open the practice staging instructions. Find the configuration settings the site needs on staging, such as the address of a data store. Write down the name of each setting only.
5. Write the intended target: the practice staging environment named in the instructions. Check that it is not a live website.
6. Check your notes and your Claude Code prompts for secret values, such as passwords, keys and tokens. Remove any you find and tell your supervisor.

Keep secret values out of prompts and notes. Write `DATABASE_URL`, not what it is set to. A secret pasted into a prompt or a note is no longer secret.

## Self-check

- [ ] `git status` reports nothing to commit.
- [ ] You have the commit identifier of the version to stage, and it contains your Module 9 fix.
- [ ] Your record names each configuration setting and contains no secret value.
- [ ] The intended target is the practice staging environment.

## What to record

Write the **Version to stage** below: the Git checkpoint, open issues, the names of the configuration settings and the intended target.
