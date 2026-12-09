# TaskHub Lite

This React and JavaScript app follows the [Firebase workbook](../TaskHub_Lite_Firebase_Workbook.docx). Milestone 01 initializes the Firebase clients. Milestone 02 adds sign-in and the workspace access gate.

## 1. Set up your Firebase project

1. Open the Firebase console and sign in with your Google account. Create a project named **TaskHub Lite**. Decline Google Analytics and any optional Gemini setup. Open **Usage and billing** and confirm the **Spark** plan. Keep billing unlinked. [Firebase console](https://console.firebase.google.com/) · [Firebase pricing plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)
2. On **Project Overview**, click the **Web** icon (`</>`) to register a web app. Give it a nickname such as `taskhub-lite-web`. Leave the Hosting checkbox clear if shown. You can recover the config later from **Project settings → General → Your apps → SDK setup and configuration → Config**. [Firebase web setup](https://firebase.google.com/docs/web/setup)
3. Open **Firestore Database** in the same project. Create a **Standard edition** database and keep its ID **`(default)`**. Choose a location close to your expected users, then select **Start in production mode**. The location is fixed once you create the database. Production mode starts with browser reads and writes denied. [Create a Firestore database](https://firebase.google.com/docs/firestore/manage-databases) · [Firestore locations](https://firebase.google.com/docs/firestore/locations)

## 2. Add your web app settings

Open `.env.local` in this project folder. The blank file is ready to fill in. If it is missing on another copy of the project, run `Copy-Item .env.example .env.local` from PowerShell.

| Firebase config key | `.env.local` variable |
| --- | --- |
| `apiKey` | `VITE_FIREBASE_API_KEY` |
| `authDomain` | `VITE_FIREBASE_AUTH_DOMAIN` |
| `projectId` | `VITE_FIREBASE_PROJECT_ID` |
| `appId` | `VITE_FIREBASE_APP_ID` |

Paste the value after `=` on each line. Leave `VITE_FIREBASE_DATABASE_URL` blank until Milestone 08. Vite makes `VITE_` values available to browser code through `import.meta.env`. The Firebase web config identifies your project, and Firestore Security Rules decide what the browser may read or write. Keep service account keys and other private credentials out of browser config. [Vite environment variables](https://vite.dev/guide/env-and-mode.html) · [Firebase web setup](https://firebase.google.com/docs/web/setup)

## 3. Run and verify

In PowerShell, from this `taskhub-lite` folder, run the following. Use `npm.cmd ci` first on a fresh checkout to install the packages recorded in `package-lock.json`.

```powershell
npm.cmd run dev
```

Open the local URL Vite prints. Stop and restart Vite after editing `.env.local` so it reloads the settings.

1. Open **Firebase setup** (`/setup`). Confirm the page shows **Auth and Firestore initialized** with the project ID you expect. This verifies the browser created the two SDK clients.
2. Under **Firestore Database → Rules**, confirm the default rules deny client reads and writes (`allow read, write: if false`).
3. In the app, click **Check Firestore access**. It asks the server for one document at `milestoneChecks/setup` while signed out. You do not need to create that document. The expected result is `permission-denied`. The check sends a read only and verifies denial for that specific path. [Firestore production-mode rules](https://firebase.google.com/docs/firestore/quickstart)

`npm.cmd run build` builds the frontend, and `npm.cmd run lint` checks the JavaScript and React code. `npx.cmd firebase --version` checks the locally installed Firebase CLI. Firebase CLI login is used later for deployment.

## Milestone 02 Firebase Console setup

Use the same Firebase project you created in Milestone 01. Your Google account signs you into the Firebase Console as a developer. The test accounts you create through TaskHub Lite appear under **Authentication → Users** in that project.

1. Open **Authentication** in the Firebase Console and click **Get started** if prompted. Under **Sign-in method**, enable **Email/Password** and save. The Email link option can stay off. [Firebase email and password setup](https://firebase.google.com/docs/auth/web/password-auth)
2. Under **Sign-in method**, enable **Google** and save. Choose a project support email if the console asks for one. [Firebase Google sign-in setup](https://firebase.google.com/docs/auth/web/google-signin)
3. Under **Authentication → Settings → Authorized domains**, add `localhost` if it is missing. Open the Vite URL using the `localhost` hostname and the port it prints. Enter the hostname by itself in the console. [Firebase authorized domains](https://firebase.google.com/docs/auth/faq-and-troubleshooting)

### Test the sign-in flow

1. Open `/register` and create test account A with an email and password. Repeat with account B in a separate browser profile. Check **Authentication → Users** for the two user IDs (UIDs). Use these in Milestone 03.
2. Refresh `/board` and confirm you are still signed in. Then click **Sign out** and open `/board` again. It should send you to `/login`. Sign back in with the same test account.
3. Try **Continue with Google** using a separate test Google account. The first Google sign-in for that account creates its Firebase Auth record. [Firebase Google sign-in behavior](https://firebase.google.com/docs/auth/web/google-signin)
4. Expect **Workspace access could not be verified (permission-denied)** after signing in while Firestore still uses the Milestone 01 production rules. Keep those rules in place until Milestone 04. After the new rules allow users to read their own membership document, a successful lookup with no `users/{uid}` document shows **Access pending**. A profile with an approved role grants access. [Firestore production rules](https://firebase.google.com/docs/firestore/quickstart)

### Follow the code

1. `AuthForm.jsx` calls the appropriate Firebase SDK function for email registration, email sign-in, or a Google popup. Registration signs the new user in and Firebase assigns a UID. Firebase's default web persistence restores the session on refresh when the browser supports local persistence. [Firebase Authentication persistence](https://firebase.google.com/docs/auth/web/auth-state-persistence)
2. `AuthProvider.jsx` uses `onAuthStateChanged()` to learn when Firebase has restored a session or a user signs in or out. For a signed-in user, it starts a Firestore `onSnapshot()` listener on that user's `users/{uid}` document. It waits for a server snapshot before granting app access and stops the previous listener on sign-out or account changes. [Firebase Auth setup](https://firebase.google.com/docs/auth/web/start) · [Firestore listeners](https://firebase.google.com/docs/firestore/query-data/listen)
3. `Board.jsx` uses those results to show the right screen. Authentication tells us **who signed in**. The membership document tells us **whether they belong to this workspace**. Firestore Security Rules enforce access on the server.

## Milestone 05 Task CRUD and roles

`taskhub-lite/.env.local` selects the app's Firebase project. The root `.firebaserc` selects the default Firebase CLI project. Both local `firestore.rules` files contain the Milestone 04 rules so the root and app deployment configurations agree.

1. Open `/board` as admin A and select **Add task**. Choose a workspace member as the assignee. A new task starts in **To do**. Move it with its **Status** dropdown. Try **Edit** to change its title, priority, or assignee and **Delete** to remove a temporary task.
2. Use the admin UI to create the four sample tasks below. Use separate browser profiles for A and B so you can compare the same board as two users.
3. As B, open **Live board**. B can move only B's assigned tasks. Test a title change or a status change on A's task directly with the client SDK or Rules Playground and expect `permission-denied`. Sign in as C, with no membership document, and confirm that `/board` shows **Access pending**.

| Task | Assignee | Priority | Status |
| --- | --- | --- | --- |
| Build login screen | A | High | Done |
| Build chat | B | Medium | In progress |
| Test access rules | B | High | To do |
| Write README | A | Low | To do |

`members.js` loads the member directory with `getDocsFromServer()` and maps member UIDs to names. In `taskStore.js`, `addDoc()` creates the task ID, `updateDoc()` sends the changed fields, and `deleteDoc()` removes the task. `serverTimestamp()` supplies the times checked by the rules. A status change sends only `status` and `updatedAt`. [Read Firestore data](https://firebase.google.com/docs/firestore/query-data/get-data) · [Write Firestore data](https://firebase.google.com/docs/firestore/manage-data/add-data)

## Milestone 06 Queries indexes and a live board

1. Open **Live board** as A and B in separate browser profiles. As A, move a task between statuses. Watch it move in B's browser without refreshing. Both accounts need their membership documents and the published Milestone 04 rules.
2. Pick **To do** and **high** in the filters. Check that only matching tasks appear. Move one to **Done** in the other browser and watch it disappear from the filtered view.
3. With more than 10 tasks, open **Task list** and try **Next** and **Previous**. Change a filter and check that the list goes back to page 1. If other users are editing tasks, **Refresh list** restarts at page 1 with the latest order.

`taskStore.js` builds one Firestore query for both views. `where()` adds the selected equality filters. `orderBy('updatedAt', 'desc')` puts recently updated tasks first. `documentId()` breaks ties when two timestamps match. `limit(50)` bounds the live results, and the board shows a notice when it reaches that limit. [Sort and limit queries](https://firebase.google.com/docs/firestore/query-data/order-limit-data)

`TaskBoard.jsx` calls `onSnapshot()` inside a React effect. Firestore sends the initial result, then sends new snapshots as tasks move within, enter, or leave that query. The effect returns Firestore's unsubscribe function. React runs it when filters change, when you switch to the list, and when the board unmounts, such as on sign-out. The listener supplies the board's task state after writes as well. [Firestore listeners](https://firebase.google.com/docs/firestore/query-data/listen)

`TaskList.jsx` reads 10 tasks at a time and stores the last Firestore document snapshot as the cursor for `startAfter()`. Previous uses the earlier cursor, and the ordering can shift between reads as tasks are edited. [Firestore query cursors](https://firebase.google.com/docs/firestore/query-data/query-cursors)

From the repository root, `firebase deploy --only firestore:indexes --project taskhub-lite-v2` applies the three task indexes in [firestore.indexes.json](../firestore.indexes.json). The combinations cover status, priority, and both filters together, each with the newest-updated sort. Firestore appends the document ID in descending order because `updatedAt` is descending. If a query asks for a missing index, open the link in the app's error and retry after the index is ready. [Manage Firestore indexes](https://firebase.google.com/docs/firestore/query-data/indexing) · [Index ordering](https://firebase.google.com/docs/firestore/query-data/index-overview)

## Milestone 07 Real-time team chat

Open **Team chat** (`/chat`) as A and B in separate browser profiles. Send `Can you test the board?` as A and reply `Testing now` as B. Each message should appear in the other browser without a refresh. Switch to **Workspace** and back, and confirm each message still appears once. Sign in as C to check that chat shows **Access pending** without loading messages. Try an empty message or one over 1,000 characters to see how the form limits input.

The existing Milestone 04 rules already cover `messages/{messageId}`. Firestore checks that the client is a member, the `senderId` is the signed-in user's UID, and `createdAt` matches server time. The rules reject message edits and deletes. To test the server checks, use the Firebase Rules Playground as B and simulate creating a message with A's UID or updating an existing message. Both should be denied. [Test Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)

`chatStore.js` watches the newest 30 documents using `orderBy('createdAt', 'desc')` and `limit(30)`. It reverses each result so the oldest message in that window appears first. `TeamChat.jsx` starts the listener in a React effect and unsubscribes when you leave the route or sign out. The chat starts with fresh state when the signed-in UID changes. [Firestore listeners](https://firebase.google.com/docs/firestore/query-data/listen)

The send form trims the text and saves `text`, `senderId`, and `createdAt` using `addDoc()` and `serverTimestamp()`. Firestore can show the sender's local write in a snapshot before the server acknowledges it. A pending message shows **Sending…** until Firestore resolves the timestamp. The receiving browser gets the message after the write reaches Firestore. [Events for local writes](https://firebase.google.com/docs/firestore/query-data/listen#events_for_local_changes)

## Milestone 08 Realtime Database presence

Use the default **Realtime Database** in the same Firebase project as Auth and Firestore. The exact database URL belongs in `VITE_FIREBASE_DATABASE_URL` in `.env.local`. Restart Vite after changing the URL. If a database still needs to be created in a new project, select **Start in locked mode**. [Realtime Database setup](https://firebase.google.com/docs/database/web/start)

Use [database.rules.json](../database.rules.json) in **Realtime Database → Rules**. You can deploy it from the repository root with `firebase deploy --only database --project taskhub-lite-v2`. The rules let allowlisted members read `presence`, and each member can write only `presence/<their own UID>`. Browsers can't edit the allowlist. [Realtime Database Security Rules](https://firebase.google.com/docs/database/security)

1. Copy your two test UIDs from **Authentication → Users**. In **Realtime Database → Data**, add a top-level `members` object with each exact UID set to the boolean `true`. Use the same IDs as the Firestore `users` documents. Keep test account C out of `members`.
2. Sign in as A and B in separate browser profiles with one tab per account. Open Workspace or Team chat and look under **Member presence**. Try navigating between the two screens. Each user's status should stay online.
3. Close B's tab without signing out. Keep A open and watch B change to **Offline** with a last-seen time after Firebase detects the lost connection. Reopen B and also try **Sign out** to compare a deliberate logout with a disconnect.
4. In the Realtime Database Rules Playground, simulate B writing `presence/<UID_A>` and C reading `/presence`. Both should be denied. Use the Firebase Console to manage the allowlist. To revoke a member, remove their Firestore membership and Realtime Database allowlist entry, then clear their old presence record if necessary.

`PresenceProvider.jsx` starts after Firebase Auth and the Firestore membership check approve the user. It sits above the routes, so navigating between Workspace and Team chat keeps the same presence session. The display combines the Firestore member directory with the Realtime Database status map.

`presenceStore.js` listens to `/.info/connected`, which tells this browser whether it is connected to Realtime Database. It first registers `onDisconnect()` to write `online: false` and a server timestamp. After Firebase acknowledges that instruction, the app writes `online: true`. Registering the offline write first covers a connection loss just after the online write. `onValue()` listens to `/presence` so other browsers see that change without a refresh. The logout button tries to write offline before signing out and gives the write a short timeout so a lost connection can't block sign-out. [Connection state and onDisconnect](https://firebase.google.com/docs/database/web/offline-capabilities)

This milestone tracks one browser tab per account. With two tabs for the same account, closing one can write offline while the other is still connected.

## Milestone 09 Offline data and synchronisation

Use the local Vite app with your existing Firebase project. The offline lab is on `/board` and controls only this tab's Firestore connection. Firebase Auth, the app's web server, and Realtime Database presence use their own connections.

### Queue a write with the memory cache

1. Open the live board as admin A and member B in separate browser profiles. Have A assign a test task to B. Leave both boards on **All statuses** so the card stays visible when it moves.
2. In B's browser, open **Firestore offline lab** and click **Go offline (Firestore)**. The board should say **Showing cached tasks**. Move B's assigned task to another status. It should move immediately in B's browser and show **Pending sync**. A still sees the old status.
3. Click **Reconnect Firestore** in B's browser. Wait for the pending indicator to clear and check that A sees the new status without refreshing. If Firestore rejects the queued write, B sees the error and the listener restores the server's version of the task. Reconnect and let pending writes finish before reloading the memory-cache tab.

### Compare a reload with each cache

1. After every write has synced, enable **Keep Firestore paused on reload for the cache test** on B's **Memory cache** tab. Pause Firestore and reload. The tab keeps the network paused, and the in-memory task data is gone. Click **Reconnect Firestore** to load the board again. With this checkbox off, reloading re-enables Firestore.
2. In the dedicated test profile, check the trusted-profile box, then click **Use persistent cache and reload** while Firestore is connected. Wait for tasks and member names to load. Pause Firestore, reload, and compare. Cached tasks should appear in a **read-only** preview. Reconnect to verify membership and regain editing.
3. After testing, reconnect and click **Use memory cache and reload**. Firestore's IndexedDB data can remain on the device after sign-out or after switching modes. Clear the dedicated test profile's site data if you want to remove it, after any pending writes have synced. [Firestore offline persistence](https://firebase.google.com/docs/firestore/manage-data/enable-offline)

### Follow a change through the app

- `firebase.js` selects the cache during initialization. The published build uses memory. The Vite development lab can opt into `persistentLocalCache()` with `persistentSingleTabManager()`. The test settings live in `sessionStorage` so they survive a reload of that tab. `disableNetwork()` and `enableNetwork()` pause and restore Firestore. [Firestore network and cache APIs](https://firebase.google.com/docs/reference/js/firestore)
- `taskStore.js` reads `fromCache` and `hasPendingWrites` from Firestore snapshots. `TaskBoard.jsx` lets the listener display the local change immediately and attaches an error handler to the write promise. The promise waits for Firestore to answer. When the backend acknowledges the write, the snapshot metadata updates and the pending indicator clears. [Firestore listeners and local writes](https://firebase.google.com/docs/firestore/query-data/listen#events_for_local_changes)
- `AuthProvider.jsx` keeps an already-verified session open when Firestore switches to cache. A fresh page load waits for server verification unless you opted into the read-only cache preview in the development lab. The server evaluates Security Rules when a queued write reaches it. When two accepted writes change the same field, the last write wins. [Firestore offline behaviour](https://firebase.google.com/docs/firestore/manage-data/enable-offline)

## Milestone 11 Hosting and final checks

The root `firebase.json` publishes the Vite build in `taskhub-lite/dist`. Its rewrite serves `index.html` on application routes such as `/board` and `/chat`, so React Router can open those URLs directly. Firebase Hosting serves the app files over HTTPS. Firebase Auth and the database rules enforce workspace access. [Firebase Hosting setup](https://firebase.google.com/docs/hosting/quickstart) · [Hosting rewrites](https://firebase.google.com/docs/hosting/full-config#rewrites)

From the repository root, with `taskhub-lite/.env.local` pointing to `taskhub-lite-v2` and the CLI signed in, run:

```powershell
npm.cmd --prefix taskhub-lite run lint
npm.cmd --prefix taskhub-lite run build
.\taskhub-lite\node_modules\.bin\firebase.cmd deploy --only hosting --project taskhub-lite-v2
```

Use the [hosted app](https://taskhub-lite-v2.web.app/) for A/B/C acceptance tests. If a Google popup reports `auth/unauthorized-domain`, check **Authentication → Settings → Authorized domains** for `taskhub-lite-v2.web.app`. Local and hosted sign-in sessions are stored separately by the browser. Sign in on the hosted origin when you first open it. [Auth setup and domains](https://firebase.google.com/docs/auth/faq-and-troubleshooting)

| Account | Check on the hosted app |
| --- | --- |
| A, workspace admin | Sign in, refresh, create a synthetic task, assign it to B, then edit and delete a test task. Try a status or priority filter. |
| B, workspace member | Sign in from a separate browser profile. Verify A's changes appear on the board without refreshing. Change the status of B's assigned task. Send a chat reply and check that A receives it. |
| A and B | Verify online status with one tab per account. Close B's tab and watch A's member list for B's offline status. |
| C, signed in without a membership record | Verify **Access pending** on `/board` and `/chat`. Keep C out of the Realtime Database `members` allowlist as well. |
| Signed out | Open `/board` and `/chat` directly. The app should take you to `/login`. |

Use **Rules Playground** or a client SDK session with test account B to confirm that Firestore denies changing B's role, editing a task title as B, and posting a message with A's UID. Repeat the offline queue experiment in the local Vite app. The hosted app uses the memory cache. The test build follows the Milestone 09 feature set after the rollback of Milestone 10. [Test Security Rules](https://firebase.google.com/docs/rules/simulator) · [Firestore offline persistence](https://firebase.google.com/docs/firestore/manage-data/enable-offline)

## How the files fit together

| Path | Purpose |
| --- | --- |
| `src/main.jsx` | Mounts React into `index.html`. |
| `src/App.jsx` | Loads Firebase, defines the routes, and provides sign-out. |
| `src/lib/firebase.js` | Reads and validates the settings, calls `initializeApp()`, then exports `app`, `auth`, and `db` for the rest of the app to share. |
| `src/auth/AuthProvider.jsx` | Tracks the Firebase Auth session and listens for changes to the signed-in user's membership. |
| `src/auth/WorkspaceGate.jsx` | Checks membership before mounting the board or chat. |
| `src/pages/` | Contains the sign-in forms, workspace gate, and the original Firebase setup check. |
| `src/features/tasks/` | Contains the task board, admin editor, and Firestore reads and writes. |
| `src/features/chat/` | Contains the message history, send form, and chat listener. |
| `src/lib/members.js` | Loads the directory used to display members' names on the board and in chat. |
| `src/features/presence/` | Maintains the Realtime Database presence session and displays member status. |
| `database.rules.json` | Controls reads and writes for Realtime Database presence. |
| `.env.example`, `.env.local`, `.gitignore` | The reusable settings template, your local copy, and the rule that keeps your local copy out of Git. |
| `package.json` and `package-lock.json` | Describe the dependencies and record the exact versions resolved by npm. The `firebase` SDK runs in the app, `react-router-dom` supports later navigation, and `firebase-tools` runs in the terminal. |

The `.jsx` files are JavaScript files that include React's HTML-like markup. The `.js` files contain JavaScript without that markup. When a workbook snippet refers to `src/lib/firebase.ts`, use `src/lib/firebase.js` here. When you add React components from later milestones, give them the `.jsx` extension and leave out TypeScript type annotations.

## Where realtime comes in

The setup check uses `getDocFromServer()` for a one-time request. The membership gate watches one document with `onSnapshot()`. The live task board watches a whole query with the same method. For online presence, the workbook uses the separate Firebase Realtime Database service and its `onDisconnect()` feature. [Firestore listeners](https://firebase.google.com/docs/firestore/query-data/listen) · [Realtime Database presence](https://firebase.google.com/docs/database/web/offline-capabilities)
