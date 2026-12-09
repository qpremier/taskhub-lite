# TaskHub Lite

Day 1, Milestone 01 of the [Firebase workbook](../TaskHub_Lite_Firebase_Workbook.docx) sets up a React and JavaScript app with one shared Firebase app, Authentication client, and Cloud Firestore client.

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

1. Confirm the page shows **Auth and Firestore initialized** with the project ID you expect. This verifies the browser created the two SDK clients.
2. Under **Firestore Database → Rules**, confirm the default rules deny client reads and writes (`allow read, write: if false`).
3. In the app, click **Check Firestore access**. It asks the server for one document at `milestoneChecks/setup` while signed out. You do not need to create that document. The expected result is `permission-denied`. The check sends a read only and verifies denial for that specific path. [Firestore production-mode rules](https://firebase.google.com/docs/firestore/quickstart)

`npm.cmd run build` builds the frontend, and `npm.cmd run lint` checks the JavaScript and React code. `npx.cmd firebase --version` checks the locally installed Firebase CLI. Firebase CLI login is used later for deployment.

## How the files fit together

| Path | Purpose |
| --- | --- |
| `src/main.jsx` | Mounts React into `index.html`. |
| `src/App.jsx` | Shows the SDK initialization result and runs the optional Firestore access check. |
| `src/lib/firebase.js` | Reads and validates the settings, calls `initializeApp()`, then exports `app`, `auth`, and `db` for the rest of the app to share. |
| `src/auth/` and `src/pages/` | Reserved for the auth provider and pages such as Login, Register, Board, and Chat. |
| `src/features/tasks/` and `src/features/presence/` | Reserved for task and presence logic. |
| `.env.example`, `.env.local`, `.gitignore` | The reusable settings template, your local copy, and the rule that keeps your local copy out of Git. |
| `package.json` and `package-lock.json` | Describe the dependencies and record the exact versions resolved by npm. The `firebase` SDK runs in the app, `react-router-dom` supports later navigation, and `firebase-tools` runs in the terminal. |

The `.jsx` files are JavaScript files that include React's HTML-like markup. The `.js` files contain JavaScript without that markup. When a workbook snippet refers to `src/lib/firebase.ts`, use `src/lib/firebase.js` here. When you add React components from later milestones, give them the `.jsx` extension and leave out TypeScript type annotations.

## Where realtime comes in

The setup button uses `getDocFromServer()` to make a one-time request. Later, the board will use Firestore's `onSnapshot()` to receive the current task data and subsequent changes. Two browser sessions can then see the same task move without refreshing. For online presence, the workbook uses the separate Firebase Realtime Database service and its `onDisconnect()` feature. Both will reuse the same Firebase app configuration. [Firestore listeners](https://firebase.google.com/docs/firestore/query-data/listen) · [Realtime Database presence](https://firebase.google.com/docs/database/web/offline-capabilities)
