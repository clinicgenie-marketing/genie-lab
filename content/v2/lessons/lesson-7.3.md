# Lesson 7.3: Reuse related layouts

**Outcome:** Build the journey's remaining pages from shared components, and test that the layout holds with different content.

**Starting materials:** Your first supporting page from Lesson 7.2 and your journey map.

## Practical steps

1. Look at the pages still to build in your journey map. Identify which of them share a layout with the page you built, such as two service pages.
2. Ask Claude to inspect: "In [path of the first supporting page], tell me which parts are common to any page of this kind and which are specific to this page's content. Do not change anything."
3. Write a scoped prompt that separates the common components from the page-specific content, then builds the next page from the common components. End with "Stop after the plan."
4. Read the plan, correct it if needed and tell Claude to implement it.
5. Test the layout with harder content. Temporarily give one page a long heading, or remove an optional section. Check the page at desktop width and at phone width, then restore the real content.
6. On each page, select its next action and check its destination against your journey map.
7. Open the first supporting page again and check that separating the components did not change it.
8. Commit the pages with a clear message.

## Self-check

- [ ] The related pages use the same components, and only their content differs.
- [ ] The layout held with a long heading or a missing optional section, at both widths.
- [ ] Each page's next action goes to the destination in your journey map.
- [ ] The temporary test content is removed.

## What to record

Write about the **Common components and page-specific content** below: what you separated, the long heading or optional section you tested, and each page's destination.
