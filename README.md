
# MessMate 🍽️

**Find what's cooking on campus.**

MessMate is a campus food availability platform that helps students explore daily menus and check food availability across different campus dining areas.

🌐 **Live Application:** https://messmate-sigma-three.vercel.app/

## Features

- **Three dining areas:** Browse the Mess, Main Canteen and Night Canteen.
- **Daily menus:** View published food menus.
- **Food search:** Search for food items across dining areas.
- **Availability tracking:** Check whether food items are available.
- **Thought of the Day:** A daily thought displayed on the homepage.
- **Admin dashboard:** Manage food items, menus and availability.
- **Admin invitations:** Admin access is invitation-based.
- **Installable app:** Add MessMate to your phone's Home Screen for an app-like experience.

## Tech Stack

- Next.js
- React
- TypeScript
- Supabase
- Tailwind CSS
- Vercel

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/taratazmeen-web/messmate.git
cd messmate
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root.

Add the following variables using your own Supabase project credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
```

**Important:** Never commit `.env.local` or expose your Supabase secret key.

### 4. Run the development server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### 5. Build for production

```bash
npm run build
```

## Install MessMate on Your Phone

**iPhone:**
1. Open the live application in Safari.
2. Tap the Share icon.
3. Select Add to Home Screen.
4. Tap Add.

**Android:**
1. Open the live application in Chrome.
2. Open the browser menu.
3. Select Install app or Add to Home Screen, if available.

## Project Status

MessMate is deployed and available online.

The application is built to make campus food information easier to access while providing administrators with tools to manage menus and availability.

---

**Built with ❤️ for a better campus food experience.**
