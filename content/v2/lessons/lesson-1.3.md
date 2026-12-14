# Lesson 1.3: Find the hero before editing

**Outcome:** Explain how the words of the hero heading reach the page, before changing anything.

**Starting materials:** The practice project running from Lesson 1.2: the local preview in your browser and Claude Code in the second terminal.

## Practical steps

The hero is the first section of the homepage, and its heading is the largest text in it.

1. In the local preview, read the hero heading. Select the words and copy them exactly.
2. In VS Code, choose **Edit**, then **Find in Files**. Paste the heading and read the list of files that contain it.
3. Ask Claude to inspect without editing. Type: "Inspect how the homepage gets the text of its hero heading. Do not change any files. Tell me which file holds the words and which file puts them on the page."
4. Open the file Claude names as putting the heading on the page. Find the line that refers to the heading text, then follow that reference to the content file or component that holds the words.
5. Compare Claude's answer with your own search results from step 2. If they differ, ask Claude to explain the difference, still without editing.
6. Open the **Source Control** panel in VS Code. Check that it lists no changed files.

## Self-check

- [ ] Your search found the heading's exact words in the project.
- [ ] You opened both the file that holds the words and the file that puts them on the page.
- [ ] Source Control shows no changed files.

## What to record

Answer the question below in your own words. Name the files by their paths, as VS Code shows them.
