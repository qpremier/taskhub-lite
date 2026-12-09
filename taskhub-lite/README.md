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
3. As B, use **Refresh board** to fetch new work. B can move only B's assigned tasks. Test a title change or a status change on A's task directly with the client SDK or Rules Playground and expect `permission-denied`. Sign in as C, with no membership document, and confirm that `/board` shows **Access pending**.

| Task | Assignee | Priority | Status |
| --- | --- | --- | --- |
| Build login screen | A | High | Done |
| Build chat | B | Medium | In progress |
| Test access rules | B | High | To do |
| Write README | A | Low | To do |

`taskStore.js` reads the task collection and member directory with `getDocsFromServer()`. It maps each member's UID to a display name. `addDoc()` creates the task ID, `updateDoc()` sends the changed fields, and `deleteDoc()` removes the task. `serverTimestamp()` supplies the times checked by the rules. A status change sends only `status` and `updatedAt`. [Read Firestore data](https://firebase.google.com/docs/firestore/query-data/get-data) · [Write Firestore data](https://firebase.google.com/docs/firestore/manage-data/add-data)

Your own changes appear after Firestore confirms the write. For changes made in another browser, use **Refresh board**. Milestone 06 uses `onSnapshot()` for the task board so Firestore sends both the initial result and later changes. [Firestore listeners](https://firebase.google.com/docs/firestore/query-data/listen)

## How the files fit together

| Path | Purpose |
| --- | --- |
| `src/main.jsx` | Mounts React into `index.html`. |
| `src/App.jsx` | Loads Firebase, defines the routes, and provides sign-out. |
| `src/lib/firebase.js` | Reads and validates the settings, calls `initializeApp()`, then exports `app`, `auth`, and `db` for the rest of the app to share. |
| `src/auth/AuthProvider.jsx` | Tracks the Firebase Auth session and listens for changes to the signed-in user's membership. |
| `src/pages/` | Contains the sign-in forms, workspace gate, and the original Firebase setup check. |
| `src/features/tasks/` | Contains the task board, admin editor, and Firestore reads and writes. |
| `src/features/presence/` | Reserved for presence logic. |
| `.env.example`, `.env.local`, `.gitignore` | The reusable settings template, your local copy, and the rule that keeps your local copy out of Git. |
| `package.json` and `package-lock.json` | Describe the dependencies and record the exact versions resolved by npm. The `firebase` SDK runs in the app, `react-router-dom` supports later navigation, and `firebase-tools` runs in the terminal. |

The `.jsx` files are JavaScript files that include React's HTML-like markup. The `.js` files contain JavaScript without that markup. When a workbook snippet refers to `src/lib/firebase.ts`, use `src/lib/firebase.js` here. When you add React components from later milestones, give them the `.jsx` extension and leave out TypeScript type annotations.

## Where realtime comes in

The setup button uses `getDocFromServer()` for a one-time request. The membership gate uses `onSnapshot()` to receive the current membership and future changes. After the rules are in place, an admin can approve a waiting user and that user's screen will update without a refresh. The board will later use the same listener pattern for changes to tasks. For online presence, the workbook uses the separate Firebase Realtime Database service and its `onDisconnect()` feature. [Firestore listeners](https://firebase.google.com/docs/firestore/query-data/listen) · [Realtime Database presence](https://firebase.google.com/docs/database/web/offline-capabilities)
