# Lesson 11.3: Verify delivery

**Outcome:** Verify the change against the original problem and the behaviour around it, then verify the same version on practice staging.

**Starting materials:** The implemented change in the local preview, your acceptance criteria, and the practice staging instructions from Module 10.

## Practical steps

1. Repeat the steps you used in Lesson 11.1 to reproduce the starting behaviour, in the local preview at phone width. Observe what happens now.
2. Check each acceptance criterion in turn and write what you observed.
3. Test related behaviour: the other links on the service page, the outlet page the new link opens, and Back from that page.
4. Test every affected layout. The brief is about mobile visitors, so check phone width first, then check that desktop width is unchanged or still correct.
5. Read the diff in **Source Control**. Account for every changed file.
6. Run the documented checks, commit with a clear message and copy the commit identifier.
7. Deploy this version to practice staging with the authorised practice workflow from Module 10. Use no other environment.
8. Confirm the version on staging matches your commit identifier, then repeat steps 1 to 4 on staging.

## Self-check

- [ ] The original problem no longer occurs when you repeat the same steps.
- [ ] You tested related behaviour, not only the new link.
- [ ] You checked each affected layout.
- [ ] The version on practice staging matches your checkpoint, and you verified the criteria there.

## What to record

Write your **Delivery verification** below: the original issue and the related behaviour you tested on each affected layout, the checkpoint, and the version you verified on practice staging.
