# Still In?

A small RSVP app for plans where one person's answer depends on someone else. If Alex is driving Maya and Sam to dinner, Alex cancelling changes the headcount even though neither rider has edited their reply.

[Download the 32-second dinner demo (MP4)](https://github.com/vishalraghav0290/still-in/raw/refs/heads/main/docs/dinner-demo.mp4) · [Try it yourself](#60-second-dinner-demo)

![Pasta Night after Alex cancels. Jamie is confirmed, Maya and Sam are waiting on Alex, and Alex has declined.](docs/dinner.png)

## Run locally

Use Node.js 22.13+ on the 22.x line or Node.js 24+, with npm. Tested on Node.js 24.

```sh
git clone https://github.com/vishalraghav0290/still-in.git
cd still-in
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Express serves the API and Vite from the same port. On first use, `mongodb-memory-server-core` downloads and runs a real MongoDB server. Allow time for that download. Local plans persist in the ignored `.data/` directory across restarts.

For an existing MongoDB installation or Atlas, copy [`.env.example`](.env.example) to `.env` and set `MONGODB_URI` with the database name. Set `PORT` there to change the port. You can skip this file for the default local setup.

```sh
cp .env.example .env
# For an existing local MongoDB, uncomment MONGODB_URI=mongodb://127.0.0.1:27017/still_in
```

To run the production build, stop the dev server first. Both commands below run from the project root.

```sh
npm run build
npm start
```

A production install that omits dev dependencies needs an existing MongoDB URI and a previously built `dist/` directory.

## 60-second dinner demo

The first visit shows the cancellation pictured above. Click **Restart demo** to get a fresh plan with all four guests confirmed. From another plan, use **My plans → Start a fresh dinner demo**.

| Step | Confirmed | Waiting | Declined |
| --- | ---: | ---: | ---: |
| Start. Alex drives, Maya and Sam depend on Alex, Jamie travels separately. | 4 | 0 | 0 |
| Click ↗ beside Alex, pick **I’m out**, save and return to the host tab. | 1 | 2 | 1 |
| Both riders now show **Waiting on Alex**. Open Maya’s ↗, pick **I’m in** and save. | 2 | 1 | 1 |
| Refresh the host tab. Sam is still waiting on Alex. | 2 | 1 | 1 |

Restarting makes a separate dinner. Existing links keep their previous data.

## Host a plan

1. Click **New plan**. Give it a name and optionally a date, time and location.
2. Use **Add guest** for each person. **Copy link** gives you that guest's private reply address. Send it only to them. Keep the host address private.
3. Guests choose **I’m in**, **I’m in if…** with another guest, or **I’m out**. They can reuse their link to change their answer.
4. Read the headcount and the explanation on each waiting row. The board updates across tabs and checks for remote replies every eight seconds while visible.

## How it works

React and plain CSS render the plan. Vite builds the client. Node.js runs Express, which uses the official MongoDB driver. There is one `plans` document per event.

```text
React form → Express API → validate replies and calculate attendance
                        → replace one MongoDB document if its version matches
                        → return the new headcount and guest list to React
```

The document holds plan details, a version, the host key hash, and an array of guests. Each guest has an ID, name, key hash and original reply. A reply is `null`, `{ choice: "in" }`, `{ choice: "out" }` or `{ choice: "if", dependsOn: guestId }`. Counts and statuses are derived on the server.

### Follow one cancellation

1. [`ReplyForm.jsx`](client/ReplyForm.jsx) submits Alex’s choice. [`saveReply`](client/api.js) sends `{ "choice": "out" }` to `PUT /api/plans/:planId/guests/:guestId/reply` with Alex’s bearer key.
2. [`app.js`](server/app.js) loads that plan and matches the key hash to a guest. The route checks the guest ID before changing Alex’s reply. [`readReply`](server/plan.js) keeps only the allowed reply fields.
3. [`planView`](server/plan.js) calls [`calculateAttendance(guests)`](server/attendance.js). Its inner `statusOf` follows each chain. Alex declines, so Maya and Sam wait. Jamie’s direct yes still counts. Their original replies stay intact.
4. [`save`](server/app.js) calls `replaceOne` with the document ID and the **version read before validation**. If another edit won, the API returns HTTP 409. The page fetches current replies so the guest can retry. This prevents two individually valid edits from forming a circle together.
5. [`Plan.jsx`](client/Plan.jsx) displays the returned counts and reasons. When Maya finds her own ride, her direct yes raises the count to two. Refreshing reads the saved replies and runs the same calculation again.

The calculation remembers finished guests for one pass. A second visit to someone on the active chain means a circle. Self-links and IDs absent from this plan also fail before a write. A missing reply counts as waiting. A chain ending at a decline or missing reply leaves each conditional guest waiting on the person they chose. With one possible dependency per guest, a pass takes linear time and space.

### Private links

- [`links.js`](server/links.js) generates a random 32-byte host key. HMAC-SHA256 of a random guest ID with that key gives the host a stable, unpredictable reply key to copy again. MongoDB stores SHA-256 hashes.
- Only creation returns the host key. Only the authenticated host can request a guest key from the dedicated link endpoint. Regular plan responses contain neither keys nor hashes. A host key cannot directly submit replies.
- Secrets go after `#` in the browser address and travel in the API's authorization header. The app avoids logging headers, bodies or raw errors. API responses use `Cache-Control: no-store`.

### File guide

| File | Responsibility |
| --- | --- |
| [`server/index.js`](server/index.js) | Connect to MongoDB, serve Vite or the build, and shut down. |
| [`server/mongo.js`](server/mongo.js) | Use a supplied URI or launch local MongoDB. Tests get temporary storage. |
| [`server/app.js`](server/app.js) | Define routes, check keys and make version-checked writes. |
| [`server/plan.js`](server/plan.js) | Create plans and guests, parse input, build safe responses and seed dinner. |
| [`server/attendance.js`](server/attendance.js) | Validate dependencies and calculate every status, reason and count. |
| [`server/links.js`](server/links.js) | Generate and hash keys. |
| [`client/index.html`](client/index.html), [`main.jsx`](client/main.jsx) | Mount React and assemble the host and guest screens. |
| [`client/usePlan.js`](client/usePlan.js) | Read private links, remember host plans, refresh tabs and ignore older responses. |
| [`client/api.js`](client/api.js) | Send authenticated requests and surface API errors. |
| [`client/Plan.jsx`](client/Plan.jsx), [`Avatar.jsx`](client/Avatar.jsx) | Show event details, guests, sharing actions, portraits and the count. |
| [`client/Dialogs.jsx`](client/Dialogs.jsx), [`ReplyForm.jsx`](client/ReplyForm.jsx) | Collect plan details, names and replies. |
| [`client/style.css`](client/style.css), [`mark.svg`](client/mark.svg), [`dinner.webp`](client/dinner.webp) | Responsive styling, logo and dinner illustration. |
| [`package.json`](package.json), [`package-lock.json`](package-lock.json) | Commands, dependencies and pinned installation. |

## Tests

```sh
npm test
npm run build
```

- [`tests/attendance.test.js`](tests/attendance.test.js) covers a two-step chain, missing replies, recovery and a three-person circle.
- [`tests/api.test.js`](tests/api.test.js) starts Express on a free port and exercises a real MongoDB collection. It checks the dinner sequence, privacy, invalid input, ownership, cross-plan references and simultaneous edits. The race test holds both writes until both requests have read the same version.
- Tests use a temporary MongoDB process by default. To use a separate test server, set `TEST_MONGODB_URI`. The suite creates and drops a uniquely named test collection. It ignores the app’s `MONGODB_URI`.

## Known limits

- Possession of a link grants access. Anyone with a guest link, including a host who copied it, can reply as that guest. There are no accounts, expiry, revocation, rate limiting or recovery. All invited guests can read the list and replies.
- **My plans** saves private host addresses in this browser. Bookmark the host address before clearing storage. Localhost links work on the same computer. For other devices use a reachable HTTPS origin and keep authorization headers out of proxy logs.
- Each plan supports up to 100 distinct guest names. Dates and times are local event details without time-zone conversion. Demo plans stay in MongoDB.
- The automatic MongoDB download requires internet access and a supported platform. Supply MongoDB URIs if the binary is unavailable.

The screenshot and [captioned demo](docs/dinner-demo.mp4) show the app running in Chromium against MongoDB. The demo follows real guest links and reloads the host page after the second edit. The dinner illustration was generated for this project. Icons come from Lucide. Bricolage Grotesque and DM Sans are served locally via Fontsource.

[Code0 session record and independent checks](docs/code0.md)
