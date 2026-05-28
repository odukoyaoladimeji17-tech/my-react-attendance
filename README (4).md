# 📖 Church Attendance Register

A full-stack church attendance management system built with **React**, **Vite**, and **Firebase**. Designed for churches that want a clean, digital way to mark, store, and view attendance records in real time.

---

## ✨ Features

- 🔐 **Login screen** — only authorised users can access the app
- 📋 **Attendance Register** — fill in names, phone numbers, and dates attended
- 📊 **Records Viewer** — admin-only live view of all submitted attendance
- 🛡️ **Admin Viewer** — separate admin panel at `/admin` with its own login, search, and dark mode
- 🌙 **Dark mode** — toggle between light and dark on every page
- 💾 **Auto-save draft** — unsubmitted registers are saved locally every 3 seconds and restored on reload
- ⚠️ **Duplicate detection** — highlights duplicate names in the register before you submit
- 🔍 **Search** — search names, groups, markers, and categories inside the Admin Viewer
- 📥 **CSV Export** — download all records as a spreadsheet
- 🖨️ **Print** — print any register directly from the browser
- 🔴 **Live updates** — new records appear instantly without refreshing

---

## 🗂️ Project Structure

```
project/
├── index.html                    ← HTML shell — change page title here
├── vite.config.js                ← Vite build config
├── package.json                  ← Project dependencies
└── src/
    ├── main.jsx                  ← React entry point (do not edit)
    ├── App.jsx                   ← Main app: routing, login screen
    ├── index.css                 ← ALL colours, fonts, spacing — main place to style
    ├── firebase.js               ← Firebase config — MUST replace with yours
    ├── components/
    │   └── Navbar.jsx            ← Top navigation bar
    └── pages/
        ├── Register.jsx          ← Attendance marking page (for teachers/markers)
        ├── Viewer.jsx            ← Admin records viewer (protected by email list)
        └── AdminViewer.jsx       ← Separate admin panel (lives at /admin route)
```

---

## 🚀 Getting Started

### Requirements

- **Node.js** version 18 or higher — download at [nodejs.org](https://nodejs.org)
- A **Firebase** account — free at [firebase.google.com](https://firebase.google.com)
- A code editor like **VS Code**

### Step 1 — Install dependencies

Open a terminal inside the project folder and run:

```bash
npm install
```

### Step 2 — Connect Firebase (see full Firebase setup below)

Replace the config in `src/firebase.js` with your own Firebase project details.

### Step 3 — Start the development server

```bash
npm run dev
```

Open your browser and go to `http://localhost:5173`

### Step 4 — Build for production

```bash
npm run build
```

This creates a `dist/` folder you can upload to any hosting platform.

---

## 🔥 Firebase Setup (Required — do this first)

This app will not work until you connect it to your own Firebase project. Follow these steps carefully.

### Step 1 — Create a Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project**, give it a name, click through the steps
3. On the project dashboard, click the **Web** icon (`</>`) to add a web app
4. Give it a nickname and click **Register app**
5. Firebase will show you a `firebaseConfig` object — copy it

### Step 2 — Replace the Firebase config

Open **`src/firebase.js`** and replace the entire config object:

```js
// src/firebase.js
const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY_HERE",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456",
}
```

> ⚠️ Keep this file private. Do not share it or commit it to a public GitHub repo.

### Step 3 — Enable Email/Password Authentication

1. In Firebase Console → **Authentication** → **Get started**
2. Click **Sign-in method** → **Email/Password** → Enable it
3. Go to the **Users** tab → **Add user**
4. Add an email and password for every person who should be able to log in
   - Teachers/markers who mark attendance
   - Admins who view records

### Step 4 — Enable Firestore Database

1. In Firebase Console → **Firestore Database** → **Create database**
2. Choose **Start in test mode** (allows all reads/writes — fine to start)
3. Choose a server location close to you and click **Done**

All attendance records will automatically save to a collection called `attendance`.

### Step 5 — Set Firestore Security Rules

Once you are ready to go live, update your rules so only logged-in users can access data:

In Firebase Console → Firestore → **Rules** tab, paste this and click **Publish**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /attendance/{doc} {
      allow read, write: if request.auth != null;
    }
  }
}
```

---

## ✏️ Customisation Guide

Every part of the app you will want to change is listed below with the exact file and location.

---

### 1. 🏷️ Change the App / Church Name

There are three places:

**`index.html`** — browser tab title:
```html
<title>Church Attendance Register</title>
```

**`src/components/Navbar.jsx`** — logo text in the top navigation bar:
```jsx
Church Register   ← change this text
```

**`src/App.jsx`** — login screen heading and subtitle (around line 77):
```jsx
<h2>Church Register</h2>
<p>Sign in to mark attendance</p>
```

**`src/pages/AdminViewer.jsx`** — Admin panel top bar title:
```jsx
<FiShield /> Admin Records   ← change "Admin Records"
```

---

### 2. 🎨 Change the Brand Colour

**`src/index.css`** — all colours are CSS variables at the top of the file:

```css
:root {
  --brand: #0f3b2c;        /* Main dark colour — used for buttons, headers */
  --brand-light: #1a5e3a;  /* Slightly lighter — used for hover states */
  --brand-ghost: #eaf5ef;  /* Very light tint — used for badges, backgrounds */
}
```

To change to a different colour, replace all three with shades of your chosen colour. Example for a deep blue church:

```css
--brand: #1e3a5f;
--brand-light: #2563eb;
--brand-ghost: #eff6ff;
```

Use a tool like [coolors.co](https://coolors.co) to pick matching shades.

---

### 3. 🌙 Change Dark Mode Colours

**`src/index.css`** — `body.dark` block:

```css
body.dark {
  --brand: #22c55e;          /* Brand in dark mode */
  --brand-light: #16a34a;
  --brand-ghost: #14532d;
  --surface: #1a1a1a;        /* Card backgrounds */
  --bg: #111111;             /* Page background */
  --border: #333333;         /* Borders */
  --text: #e5e5e5;           /* Main text */
  --text-secondary: #a3a3a3;
  --text-muted: #737373;
}
```

---

### 4. 📂 Change or Add Categories

⚠️ **Categories must be updated in THREE places** — if they don't match the app will behave incorrectly.

**Place 1 — `src/pages/Register.jsx`** (around line 238–244) — the dropdown options on the mark attendance form:

```jsx
<option value="">— Select Category —</option>
<option value="Category 1">Category 1</option>
<option value="Category 2">Category 2</option>
<option value="Category 3">Category 3</option>
```

Replace `Category 1`, `Category 2`, `Category 3` with your real names, e.g.:

```jsx
<option value="">— Select Category —</option>
<option value="Sunday School">Sunday School</option>
<option value="Youth">Youth</option>
<option value="Adults">Adults</option>
<option value="Workers">Workers</option>
```

**Place 2 — `src/pages/Viewer.jsx`** (line 14) — the category tabs in the records viewer:

```js
const CATEGORIES = [
  'Sunday School',
  'Youth',
  'Adults',
  'Workers',
]
```

**Place 3 — `src/pages/AdminViewer.jsx`** (line 12) — the category tabs in the admin panel:

```js
const CATEGORIES = ['Sunday School', 'Youth', 'Adults', 'Workers']
```

> All three lists must contain the **exact same values** — spelling and capitalisation must match.

---

### 5. 👤 Change Who Has Admin Access

Only specific email addresses can access the Records Viewer and the Admin Panel.

**`src/pages/Viewer.jsx`** — line 8:
```js
const ADMIN_EMAILS = ['odukoyaoladimeji17@gmail.com']
```

**`src/pages/AdminViewer.jsx`** — line 9:
```js
const ADMIN_EMAILS = ['odukoyaoladimeji17@gmail.com']
```

Replace with your admin email(s) in **both files**:

```js
const ADMIN_EMAILS = [
  'pastor@yourchurch.com',
  'secretary@yourchurch.com',
]
```

> These emails must also be registered as users in Firebase Authentication. Anyone not on this list will be shown "Access Denied" and automatically signed out.

---

### 6. 🌐 Change the Admin Panel URL

The Admin Viewer lives at `/admin` (e.g. `yoursite.com/#/admin`). This is set in:

**`src/App.jsx`** — line 33:
```jsx
<Route path="/admin" element={<AdminViewer />} />
```

You can change `/admin` to any path you want, e.g. `/dashboard` or `/overseer`.

---

### 7. 🖼️ Change the "No Records" Image in Admin Viewer

When there are no records, the Admin Viewer shows a placeholder image.

**`src/pages/AdminViewer.jsx`** — around line 297:
```jsx
<img src="https://th.bing.com/th/id/OIP..." alt="No register" ... />
```

Replace the `src` value with a link to any image you prefer, or a local file path.

---

### 8. 🔤 Change the Login Screen Text

**`src/App.jsx`** — `LoginScreen` function (around line 64):

```jsx
<h2>Church Register</h2>               ← Main heading
<p>Sign in to mark attendance</p>      ← Subtitle below heading
```

The Admin Viewer has its own login screen in **`src/pages/AdminViewer.jsx`** — `AdminLoginScreen` function (around line 371):

```jsx
<h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Admin Access</h2>
<p style={{ fontSize: '0.8rem', color: '#666' }}>Sign in to view all records</p>
```

---

### 9. 🖋️ Change the Font

Fonts are loaded in **`index.html`**:

```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet" />
```

- **Inter** → body text throughout the app
- **Playfair Display** → headings, titles, register headers

To change, replace the font names in the URL with any font from [fonts.google.com](https://fonts.google.com).

Then update **`src/index.css`**:
```css
body {
  font-family: "Inter", system-ui, sans-serif;  ← replace Inter
}
```

And search for `"Playfair Display"` across `Navbar.jsx`, `App.jsx`, `Register.jsx`, `Viewer.jsx`, and `AdminViewer.jsx` and replace it with your heading font name.

---

### 10. 📝 Change Table Column Names

**`src/pages/Register.jsx`** — the `<thead>` section inside the table:
```jsx
<th>#</th>
<th>Full Name</th>      ← change these
<th>Phone</th>
<th>Date Attended</th>
<th></th>
```

---

### 11. 🏠 Change the Navigation Icon

The navbar logo uses `FiHome` from the `react-icons` library.

**`src/components/Navbar.jsx`** — top of the file:
```jsx
import { FiHome, ... } from 'react-icons/fi'
```

Browse all available icons at [react-icons.github.io](https://react-icons.github.io/react-icons), pick one, and replace `FiHome` with your chosen icon name everywhere it appears in `Navbar.jsx` and `App.jsx`.

---

### 12. ⏱️ Change the Auto-Save Draft Interval

The register auto-saves a draft every 3 seconds. To change this:

**`src/pages/Register.jsx`** — around line 66:
```js
const interval = setInterval(() => {
  // saves draft...
}, 3000)  ← change 3000 (milliseconds) to any value. 5000 = 5 seconds.
```

---

### 13. ⌚ Change How Long Drafts Are Kept

By default, unsaved drafts expire after 2 hours.

**`src/pages/Register.jsx`** — around line 44:
```js
if (Date.now() - draft.timestamp > 2 * 60 * 60 * 1000)
```

Change `2 * 60 * 60 * 1000` (2 hours in milliseconds) to however long you want. For 24 hours: `24 * 60 * 60 * 1000`.

---

## 📦 Dependencies

| Package | What it does |
|---|---|
| `react` + `react-dom` | The UI framework |
| `react-router-dom` | Handles navigation between pages |
| `firebase` | Authentication + Firestore database |
| `react-icons` | All icons in the app (from Feather Icons / `fi` prefix) |
| `vite` | Development server and build tool |

---

## 🌐 Deploying the App

### Option A — Firebase Hosting (recommended, free)

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
```

When prompted:
- Public directory → `dist`
- Single-page app → `Yes`
- Overwrite `dist/index.html` → `No`

Then:
```bash
npm run build
firebase deploy
```

Your app goes live at `https://your-project.web.app`

### Option B — Netlify (drag and drop, free)

1. Run `npm run build`
2. Go to [netlify.com](https://netlify.com) → **Add new site** → **Deploy manually**
3. Drag and drop the `dist/` folder
4. Done — you get a live link instantly

> ⚠️ For Netlify, add a `_redirects` file inside the `dist/` folder with this content:
> ```
> /* /index.html 200
> ```
> This fixes page refresh issues with React Router.

### Option C — Vercel (free)

1. Push your code to a GitHub repo
2. Go to [vercel.com](https://vercel.com) → **Add new project**
3. Import the repo and click Deploy

---

## 📱 How Each Page Works

### Register page (`/`)
- Only accessible after logging in
- Fill in: Category, Group/Class name, Marked by, Month
- Then fill the attendance table row by row — Name, Phone, Date Attended
- Duplicate names are highlighted automatically
- Draft is saved every 3 seconds — if you close the browser by accident, it asks to restore
- Submit sends everything to Firestore instantly

### Records Viewer (`/viewer`)
- Only accessible to emails in the `ADMIN_EMAILS` list
- Shows all submitted registers in real time
- Filter by category tab or by month
- Toggle between "Present" and "Absent" views
- Export to CSV or print

### Admin Viewer (`/admin`)
- Has its own separate login screen (does not use the main app login)
- Only accessible to emails in the `ADMIN_EMAILS` list in `AdminViewer.jsx`
- Includes a live search bar (search by name, group, marker, category)
- Has its own dark mode toggle
- Full record list with expand/collapse per session
- Export to CSV

---

## 🔒 Security Notes

- All data is stored in **your own** Firebase project — this seller has no access to it once you replace the config
- The Records Viewer and Admin Viewer both check against `ADMIN_EMAILS` — anyone not on the list is immediately signed out
- Firebase Authentication means nobody can use the app without a login
- Update your Firestore Security Rules before going live (see Firebase Setup Step 5)

---

## 🙋 Common Questions

**Q: Someone says they can't log in**
A: Their email must be added in Firebase Console → Authentication → Users. Passwords are set there too.

**Q: Records are not showing in the Viewer**
A: Check your Firestore Rules allow reads for authenticated users. Also make sure the user's email is in `ADMIN_EMAILS`.

**Q: The app shows a blank white screen after building**
A: The app uses `HashRouter` so URLs use `#`. This should work everywhere. If not, check your Firebase config is correct.

**Q: Categories in the dropdown don't match the tabs in the viewer**
A: The category names in `Register.jsx`, `Viewer.jsx`, and `AdminViewer.jsx` must all match exactly — same spelling, same capitalisation.

**Q: How do I add a new field to the register (e.g. age, address)?**
A: In `Register.jsx`:
1. Add the field to the rows state: `{ name: '', phone: '', date: '', age: '' }`
2. Add an `<input>` for it inside the table row
3. Include it in the `entries` array when submitting: `{ name, phone, dateAttended, age }`

**Q: The Admin Viewer at `/admin` is showing a login screen even though I'm already logged in**
A: The Admin Viewer has its own independent authentication session. Log in separately there with an admin email.

**Q: How do I delete a record from Firestore?**
A: Go to Firebase Console → Firestore Database → `attendance` collection → click the document → click the **Delete document** button (trash icon).

---

## 📄 Licence

This project is sold as a one-time purchase. You are free to use, modify, and deploy it for your own organisation. You may not resell or redistribute the original source code to others.

---

*Built with React, Firebase, and care. 🙏*
