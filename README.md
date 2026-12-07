# GoalTracker

GoalTracker is a personal productivity workspace for turning long-term goals into manageable actions. It is built with **Next.js 13, React, TypeScript, Tailwind CSS and Firebase**.

## Features

- Firebase email/password and Google authentication
- Private, user-scoped goals and tasks
- Live Firestore updates
- Create goals and tasks with descriptions, priorities and due dates
- Mark items complete or active, and delete items
- Overview dashboard with completion metrics and progress visualization
- Monthly calendar and upcoming deadline agenda
- Opt-in browser notifications for tasks due today while the workspace is open
- Search goals and tasks
- Responsive workspace for desktop, tablet and mobile

## Getting started

### Requirements

- Node.js 18 or later
- npm
- A Firebase project with Authentication and Cloud Firestore enabled

### Install

```bash
git clone https://github.com/devnabibia/GoalTracker.git
cd GoalTracker
npm install
```

### Configure Firebase

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_web_api_key
```

The Firebase project identifiers are configured in `components/Utils/Firebase/Firebase.tsx`. If you are connecting a different Firebase project, replace the remaining values in that file with the matching Firebase Web App configuration.

In Firebase Console:

1. Enable **Authentication → Email/Password**.
2. Enable **Authentication → Google** if Google sign-in is required.
3. Create a **Cloud Firestore** database.
4. Add your local and production domains to Authentication's authorized domains.

### Run locally

```bash
npm run dev
```

Open http://localhost:3000.

### Production build

```bash
npm run build
npm start
```

## Firestore security

The repository includes `firestore.rules` and `firebase.json`. The rules restrict reads and writes in the goals and task collections to the authenticated owner of each document.

Deploy the rules with the Firebase CLI after selecting your Firebase project:

```bash
firebase use --add
firebase deploy --only firestore:rules
```

Do not use open Firestore rules in production.

## Deployment

Deploy the repository to Vercel using the Next.js preset. Add `NEXT_PUBLIC_FIREBASE_API_KEY` to the Vercel project's Environment Variables for **Production**, **Preview**, and **Development**, then redeploy.

## Project structure

```text
components/
  Dashboard/
    Workspace.tsx
  Utils/
    Firebase/
      Firebase.tsx
pages/
  dashboard/
    index.tsx
  login/
  signup/
styles/
  globals.css
firestore.rules
firebase.json
```

## Notes

The dashboard uses the existing `goals` and `todos` Firestore collections. Older completed-item collections are included in the security rules for compatibility. Existing Firebase users and documents are not migrated or deleted by this update.

## License

See the repository for license information.
