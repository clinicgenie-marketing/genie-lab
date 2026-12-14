# Lesson 9.1: Design a checklist

**Outcome:** Turn a visitor goal into a repeatable checklist: one successful path and one failure, each with a starting page, an action and an expected result.

**Starting materials:** Your interaction definition and failure test from Module 8, shown on this page, and the practice website in the local preview.

## Worked example

A checklist for a form with a required email field.

- **Failure.** Start on the enquiry page. Fill in every field except the email address and submit. Expected result: an error appears beside the email field, and the other entries are retained.
- **Successful path.** Without reloading, type a valid email address and submit. Expected result: the success confirmation appears and one new record is stored.

The failure is tested first, and the valid submission afterwards on the same page. That order shows the form recovers: the visitor corrects the missing value and carries on without typing everything again.

## Practical steps

1. Read your interaction definition under "Carried forward" on this page. Write the visitor goal it serves in one sentence.
2. Write the successful path. Give the starting page, each action in order and the expected result, using wording someone else could follow exactly.
3. Write one failure. Give the starting page, the action that goes wrong and the expected result, including what the visitor still has afterwards.
4. Make each expected result observable: something you can see on the page or count in the data store. Replace words such as "works" or "looks fine".
5. Follow your own checklist once in the preview, exactly as written. Where you had to guess a step, rewrite it.

## Self-check

- [ ] Both the successful path and the failure name a starting page, an action and an expected result.
- [ ] Every expected result is something a person can observe.
- [ ] You followed the checklist as written without guessing a step.

## What to record

Write your **Checklist** below: for one successful path and one failure, the starting page, the action and the expected result.
