# Lesson 8.4: Test failure and retry

**Outcome:** Test what happens when the form is used wrongly or the save fails, and count the records that result.

**Starting materials:** The form on the practice website, your decisions from Lesson 8.3 and the place where submissions are stored.

## Practical steps

1. Count the records in the place where submissions are stored. Write the number down. This is your starting count.
2. Test missing input. Fill in the form with test data, leave one required field empty and submit. Check that an error appears, that your other entries are still there and that the count has not changed.
3. Test a failed save. Open the browser's developer tools, choose the **Network** tab and set the connection to **Offline**. Submit the completed form.
4. Observe what the form does. It should say the save failed, keep your entries and let you try again. The count should not have changed.
5. Test retry. Set the connection back to online and submit again. Check that the success confirmation appears. The count should be the starting count plus one.
6. Test repeated submission. Fill in the form with new test data and select the submit button several times quickly. Count the records again. One submission should produce one record.
7. If any result differs from what you expected, describe it to Claude: what you did, what you expected and what you saw. After the correction, repeat that test from step 1.

## Self-check

- [ ] A missing required entry showed an error and kept your other entries.
- [ ] A failed save kept your entries and offered another try.
- [ ] After the retry there was exactly one new record.
- [ ] Selecting submit several times produced one record, and you counted to confirm it.

## What to record

Record the count from your repeated submission test, then answer the two questions below. Say what you observed, including any result you did not expect.

This is the module's practical checkpoint. Read the whole record once more, then select **Submit answers**. Your interaction definition and failure test are carried into Module 9.
