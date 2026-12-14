# Lesson 8.3: Decide what is saved

**Outcome:** Specify what the practice website's form saves before and after submission, who may see it, and verify each point with test data.

**Starting materials:** The form you built in Lesson 8.2 and your interaction definition.

## Worked example

You have been using a form like this throughout the course: your module record on this platform.

- **Draft.** A learner types part of an answer and refreshes the page. Their draft is recovered, and only they can see it.
- **Submitted.** The learner selects Submit answers and it succeeds. From then on, the admin can see the answers.
- **Failed submission.** The learner submits and the save fails. The task stays open and the answer is still there, ready for them to try again.

A draft and a submission are two different things. A draft is unfinished and belongs to the person typing. Submitted data is finished, is stored for the business and can be seen by the people permitted to see it.

Your task in this lesson is to make the same decisions for the form on the practice website. The two entries you record below describe the practice website's form, not this platform.

## Practical steps

1. Decide what the practice website's form keeps before the visitor submits. Either it keeps nothing, or it keeps a draft so a refresh does not lose their typing. Use the instruction pack's requirement if it has one.
2. If it keeps a draft, write where: in the visitor's own browser, or on the server. Write who can see it.
3. Write what is stored when the visitor submits: which fields, and where.
4. Write the permitted viewers of submitted data, such as "clinic staff only". A visitor must not be able to read another visitor's submission.
5. Ask Claude to inspect, not change: "Tell me what this form saves before submission and on submission, where each is stored and who can read it. Do not change anything." Compare the answer with what you decided, and correct the form if they differ.
6. Verify the draft. Type test data into the form, refresh the page and observe whether your typing returns, as you specified.
7. Verify the submission. Submit the form with test data, then open the place where submissions are stored and find your record.
8. Verify the viewers. Open the website in a private browser window, as a different visitor. Check that your draft and your submission cannot be seen there.

## Self-check

- [ ] You wrote down what is saved before submission and what is saved on submission, as two separate things.
- [ ] After a refresh, the form behaved as you specified.
- [ ] You found your submitted test record where submissions are stored.
- [ ] A different visitor could not see your draft or your submission.

## What to record

Fill in the two entries below. **Draft data on the practice website** is what the form keeps before the visitor submits. **Submitted data on the practice website** is what is stored when they submit, and who may view it.

These entries are themselves a private draft of your record until you submit your answers in Lesson 8.4.
