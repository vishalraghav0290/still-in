# Code0 review record

**Verified Code0 sessions completed: 0 of 4.** All four entries are pending.

The Frigga Cloud CLI (`@frigga-cloud/code0` 0.2.1) reported no connection, no installed hooks and no Claude command. This workspace also had no signed-in Code0 extension or prior session records. A CLI status check does not establish a review session.

The checks below were run by Codex during development, independently of Code0. The applicant's own verification remains pending. No suggestion or change is attributed to Code0.

| Requested session | Actual Code0 contribution | Independent check in this workspace | Observed outcome |
| --- | --- | --- | --- |
| 1. Review the data model | Pending | Inspect a saved plan through the MongoDB driver after Alex and Maya change their replies. Compare the document with the response. | One versioned document held all four guests. Sam still depended on Alex. Counts and statuses were absent from storage. Ordinary responses omitted keys and hashes. |
| 2. Trace a cancellation | Pending | Open Alex’s private link in Chromium, use the form, inspect the returned board, save Maya’s change, refresh and separately restart the server. | The count went from 4 confirmed to 1 confirmed, 2 waiting and 1 declined. After Maya changed her reply, 2 confirmed, 1 waiting and 1 declined persisted. |
| 3. Check for missing tests | Pending | Run the chain, ownership and race tests. Add coverage for duplicate names, invalid dates and attempts to supply a different guest or fake counts in the body. | All 10 tests passed. Competing edits yielded one success and one HTTP 409. Retrying the conflicting dependency failed as a circle. |
| 4. Review setup instructions | Pending | Clone locally into an empty directory, copy the environment example, install with `npm ci`, run `npm test`, build and start with `npm start`. Exercise the production UI against MongoDB. | Installation and build passed. Chromium completed the dinner sequence and a new-plan flow. The disk-backed database survived a restart. |

## Questions for the four sessions

1. In `server/plan.js` and `server/attendance.js`, which values belong in the document and which are derived? Could any link secrets escape through the response?
2. Follow Alex’s cancellation from `client/ReplyForm.jsx` to `replaceOne` in `server/app.js`. Where could an edit bypass ownership or the version check?
3. Read both files under `tests/`. Which realistic broken dependency, authorization or concurrency case is still untested?
4. Read the README as a first-time user. Are the Node requirement, MongoDB download, optional URI and production startup instructions sufficient?

After each real session, record the date, the specific suggestion, the applicant's independent reproduction or check, and the decision to apply or decline it with a reason. Keep private links, keys and credentials out of this record.
