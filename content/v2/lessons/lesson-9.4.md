# Lesson 9.4: Repeat a check with Playwright

**Outcome:** Automate one important interaction so it can be repeated exactly, and identify what still needs a person to judge.

**Starting materials:** Your checklist, your QA record and the practice project, which has Playwright set up. Playwright is a tool that drives a real browser from a script and checks what appears on the page.

## Practical steps

1. Open the project's `README.md` and find the command that runs its Playwright tests. Run it once and read the result, so you know the starting state.
2. Choose one important interaction from your checklist, such as submitting the form with a required field empty.
3. Ask Claude to plan the test: "Write a Playwright test for this interaction: [your steps]. It must assert this visible result: [your expected result]. Follow the project's existing tests. Stop after the plan."
4. Read the plan. Check that the test asserts something a visitor can see, such as an error message's text, and not only that the page loaded.
5. Tell Claude to write the test, then run the test command. Read the result.
6. Prove the test can fail. Temporarily change the expected text in the test to something wrong and run it again. It should fail. Restore the correct text and run it once more.
7. Check related behaviour by hand: the steps just before and after the automated interaction still work in the preview.
8. List what the test cannot judge and you inspected yourself, such as whether the error message is easy to understand or whether the layout looks right on a phone.
9. Commit the test with a clear message.

## Self-check

- [ ] The test asserts a result a visitor can see.
- [ ] You saw the test fail when the expected text was wrong, and pass when it was restored.
- [ ] You listed at least one thing that needed your own judgement.

## What to record

Answer the two questions below. Name the issue from your QA record and what you observed before and after the fix, then the check you automated and what you inspected yourself.

This is the module's practical checkpoint. Read the whole QA record once more: steps, expected result, actual result and outcome. Then select **Submit answers**. Your issue and its outcome are carried into Module 10.
