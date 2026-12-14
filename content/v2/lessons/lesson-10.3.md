# Lesson 10.3: Verify staging

**Outcome:** Put the version on practice staging with the authorised workflow and verify it there with test data.

**Starting materials:** The practice staging instructions supplied with the course, the version you identified in Lesson 10.1, and the links you followed in Module 7, shown on this page.

## Worked example

Checking one services page on staging takes three separate observations.

1. Open the services page through the navigation, starting from the staging homepage. Observe that the page loads.
2. Refresh the page. Observe that it shows the same content.
3. Copy its address, open a new tab and paste it, so the page is opened directly. Observe that it loads without the earlier steps.

A page can pass the first check and fail the third, because a server handles a direct request differently from a link followed inside the site. Observe all three outcomes on staging, not only on your own computer.

## Practical steps

Use only the authorised practice workflow in your staging instructions. Do not deploy to any other environment, and never to a live website. If the instructions are missing or a step fails, stop and ask your supervisor.

1. Open the practice staging instructions and read them to the end before running anything.
2. Follow the instructions to deploy the version you identified in Lesson 10.1. Use the commands exactly as written.
3. Open the practice staging address the workflow gives you. Copy it.
4. Confirm the version. Use the method the instructions describe, such as a version shown by the workflow, and compare it with your commit identifier.
5. Repeat the critical journey, shown under "Carried forward" on this page, on staging at desktop width. Use test data in any form.
6. Make the three checks from the worked example on the journey's final page: through navigation, after a refresh, and by direct access.
7. Repeat the journey at phone width, or on a phone if the staging address can be reached from one.

## Self-check

- [ ] You deployed with the authorised practice workflow and nothing else.
- [ ] The version on staging matches your commit identifier.
- [ ] The critical journey worked on staging with test data.
- [ ] Navigation, refresh and direct access all worked on the final page, and you checked mobile.

## What to record

Write the **Practice staging URL** below, then your **Staging verification**: how you confirmed the version, the journey you repeated with test data, and what you saw for direct access and mobile.
