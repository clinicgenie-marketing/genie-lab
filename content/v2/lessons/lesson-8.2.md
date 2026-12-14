# Lesson 8.2: Build the form and feedback

**Outcome:** Build the form with clear feedback at every stage, and complete it using only the keyboard.

**Starting materials:** Your interaction definition from Lesson 8.1, the practice project running and Claude Code.

## Practical steps

1. Write a scoped prompt from your interaction definition. Ask for four things by name: a visible label for every field, validation of required entries, a pending state while the form is saving, and a success confirmation. End with "Stop after the plan."
2. Read the plan. Check that it reuses the site's existing form and button styles, then tell Claude to implement it.
3. In the preview, check the labels. Each field has a visible label, and selecting the label puts the cursor in its field.
4. Check validation. Leave a required field empty and submit. An error message appears beside that field and says what is needed.
5. Check the pending state. Fill in the form with test data and submit. While it saves, the button shows that something is happening and cannot be selected twice.
6. Check the success confirmation. After saving, a message says the form was sent.
7. Now use only the keyboard. Reload the page and put the mouse aside. Press Tab to move through the fields, type the entries, and press Enter or Space on the button to submit.
8. As you tab, check that you can always see which field has focus, and that the order matches the order on screen.

## Self-check

- [ ] Every field has a visible label.
- [ ] An empty required field produces an error message beside that field.
- [ ] The button shows a pending state while the form saves.
- [ ] You completed and submitted the form without touching the mouse.

## What to record

Write about the **Form and feedback** below: the labels, validation, pending state and success confirmation you built, and what happened when you completed the form using only the keyboard.
