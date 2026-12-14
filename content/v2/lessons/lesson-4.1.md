# Lesson 4.1: Inspect the project

**Outcome:** Find where your selected section lives in the project, and which parts of it other pages share.

**Starting materials:** The practice project open in VS Code with the local preview running, and your selected section from Module 2, shown on this page.

## Practical steps

1. Read your selected section under "Carried forward" on this page. Find that section in the local preview.
2. In VS Code, find the file for the page that contains the section. Search for a few words of the section's visible text with **Edit**, then **Find in Files**, as you did in Lesson 1.3.
3. Open the file that builds the section itself. Note its path.
4. Find where the section's styles come from: a stylesheet, or style names written in the section's own file. Note the path.
5. Find the images and other assets the section uses. Note the path of each one.
6. Look at what the section's file imports. For each imported component, search for its name across the project and list every other file that uses it. A component used in more than one place is a shared component.
7. In the preview, open one other page or section that uses a shared component, so you know what else a change could affect.

A path is the file's location inside the project, such as `src/components/Hero.tsx`. Copy paths from VS Code: right-click the file and choose **Copy Relative Path**.

## Self-check

- [ ] Each path you noted opens the file you expect.
- [ ] Every shared component has its other uses listed, or "used only here".
- [ ] You opened at least one other use of a shared component in the preview.

## What to record

Write the **Project paths** below: the page, the section, its styles and its assets, then each shared component with its other uses.
