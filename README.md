# CampusFind AI – Enterprise-Grade AI Powered Lost & Found

CampusFind AI is a production-ready, AI-powered lost-and-found management platform designed for educational institutions. The application enables students, faculty, and administrative staff to log, track, and recover missing belongings with state-of-the-art computer vision analysis, location mapping, dynamic QR claim codes, real-time chats, and notifications.

---

## 🚀 Key Features

*   **Hybrid Database Architecture**: Runs seamlessly out of the box using a local `localStorage` mock engine, and integrates with **Firebase SDK (Auth, Firestore, Storage)** when configurations are supplied in the environment.
*   **Programmatic Client-Side AI Computer Vision**:
    *   **Dominant Color Extraction**: Programmatically samples pixel color structures inside a browser `<canvas>` elements to match average RGB vectors to standard item shades.
    *   **Object Category suggestions**: File-pattern parsing automatically suggestions matching item categories.
    *   **Text Recognition (OCR)**: Scans names and references within uploaded files to enhance keyword indexing.
*   **Proximity AI Matching Engine**: Connects lost reports to found item logs using a weighted formula:
    *   *Name similarity* (Levenshtein Distance) = 25%
    *   *Category matching* = 15%
    *   *Color similarity* (RGB Euclidean shade distance) = 10%
    *   *Location sector matching* (Campus, Building, Floor) = 15%
    *   *OCR text matching* = 10%
    *   *Image pattern alignment* = 25%
*   **Timeline Lifecycle Tracker**: Follows the item state from `Reported` $\rightarrow$ `AI Match Proximity` $\rightarrow$ `Security Verified` $\rightarrow$ `Returned to Owner`.
*   **Security Ownership Verification Modal**: Facilitates claim handovers using security details descriptions or by typing/scanning the unique **Lost Claim QR Pass**.
*   **Live Chat Session Panels**: Allows finder and owner profiles to communicate in real-time under safe parameters.
*   **Admin Dashboard Hub**: Grants administrators controls to monitor campus statistics, audit log listings, moderate users, and dispatch announcements.

---

## 🛠️ Technology Stack

*   **Core**: Next.js 15 (App Router), TypeScript 5.x, React 19.x
*   **Styling**: Tailwind CSS v4, custom glassmorphism design variables, micro-animations
*   **Libraries**: Lucide React (Icons), Framer Motion (Animations), React Hook Form & Zod
*   **Backend**: Firebase (Auth, Firestore, rules), hybrid fallback engine

---

## 📂 Project Directory Structure

```text
src/
├── app/
│   ├── admin/             # Admin moderation panel, log audit & broadcasts
│   ├── forgot-password/   # Auth reset links handler
│   ├── items/             # Catalog discovery, grid/card/list togglers, QR Scanner
│   │   └── [id]/          # Dynamic details view, timeline tracker, live chat, claims
│   │   globals.css        # Premium style tokens, glass panels, float keyframes
│   │   layout.tsx         # Global wrappers (AuthProvider, AppLayout)
│   │   login/             # Auth credentials card with rapid testing accounts panel
│   │   page.tsx           # Dashboard workspace, quick action hubs, trend charts
│   └── register/          # Account registration and role options
├── components/
│   └── layout/
│       ├── AppLayout.tsx  # Auth redirect guards, animated loading screen
│       └── Navbar.tsx     # Glass responsive nav header, notification dropdowns
├── firebase/
│   ├── config.ts          # Client SDK configuration checks
│   └── rules.rules        # Production firestore security configuration schema
├── hooks/
│   └── useAuth.tsx        # React Context tracking session state & dark/light toggles
├── services/
│   ├── ai.ts              # Weighted formulas, string matching, canvas pixel analyzer
│   ├── auth.ts            # Client hybrid auth listener system
│   └── db.ts              # Unified Firebase Firestore/LocalStorage CRUD repository
└── types/
    └── index.ts           # Shared TypeScript models (UserProfile, MatchResult, Items)
```

---

## ⚙️ Running Locally

1.  **Extract and Configure Node**: Ensure you are running Node 20.x or higher.
2.  **Install dependencies**:
    ```bash
    npm install
    ```
3.  **Run Development Server**:
    ```bash
    npm run dev
    ```
    Access the application on [http://localhost:3000](http://localhost:3000).

4.  **SSO and Firebase (Optional)**:
    Create a `.env.local` file at the root:
    ```env
    NEXT_PUBLIC_FIREBASE_API_KEY=your_key
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
    NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
    NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
    ```

---

## 🧪 Testing Rapid Login Accounts

To facilitate instant hackathon evaluations, the **Login Screen** contains a **Rapid Testing Accounts** panel. Click any role to auto-populate credentials, and hit Sign In (local presetting password is `password123`).
*   **Student Role**: `alex@campusfind.edu` (Alex Mercer)
*   **Faculty Role**: `evelyn@campusfind.edu` (Dr. Evelyn Reed)
*   **Admin Role**: `admin@campusfind.edu` (Dean Sarah Jenkins)
