# Badminton Hub

A mobile-first Progressive Web App built with Next.js 14, Tailwind CSS, NextAuth, and Prisma for managing badminton academy operations. Track students, batches, fees, payments, training logs, and historical activity with an installable interface that works offline.

## Features

- 🔐 **Secure access** with Google OAuth via NextAuth for staff and admins
- 👥 **Student profiles** with guardian, contact, batch, fee, and status metadata
- 💳 **Fee management** including monthly dues, payments, and outstanding balances
- 🧾 **Payment ledger** with method, remarks, and automatic history tracking
- 🏸 **Training & attendance logs** for daily performance notes
- 🕒 **Batch scheduling** to manage time slots and student assignments
- 📜 **Audit history** of key actions across the platform
- 📱 **PWA experience** with install prompt, offline fallback, and sync indicator

## Getting started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` and supply your credentials:

   ```bash
   cp .env.example .env.local
   ```

   - `DATABASE_URL` – PostgreSQL connection string
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` – OAuth credentials
   - `NEXTAUTH_SECRET` – random string for NextAuth session encryption

3. **Generate Prisma client & run migrations**

   ```bash
   npx prisma migrate dev
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Visit [http://localhost:3000](http://localhost:3000) and sign in with an authorized Google account.

## Progressive Web App

- Manifest is available at `/manifest.json` with 192px and 512px icons.
- Service worker (`/sw.js`) precaches the dashboard and offline fallback at `/offline`.
- Offline indicator is shown in the UI and submissions queue until connectivity returns.
- Install prompts are handled by the browser once the app is visited twice and meets PWA criteria.

## Project structure

```
app/
  (auth)/signin/    # Google login screen
  api/              # RESTful routes backed by Prisma
  offline/          # Offline fallback page
  layout.tsx        # Root layout & providers
  page.tsx          # Auth-protected dashboard
components/
  dashboard/        # Interactive dashboard UI
  providers/        # Session & PWA providers
lib/
  auth.ts           # NextAuth configuration
  prisma.ts         # Prisma singleton client
prisma/
  schema.prisma     # Database schema & enums
public/
  icons/            # PWA icons
  manifest.json     # Web app manifest
  sw.js             # Service worker
```

## Available scripts

| Command | Description |
| ------- | ----------- |
| `npm run dev` | Start Next.js in development mode |
| `npm run build` | Create an optimized production build |
| `npm run start` | Run the production server |
| `npm run lint` | Execute ESLint checks |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Apply migrations in production |

## Database schema overview

Prisma models include `User`, `Student`, `Batch`, `Payment`, `TrainingLog`, and `History`, covering authentication, scheduling, billing, and attendance workflows. Review `prisma/schema.prisma` for relationships and enums.

## Deployment notes

- Set `NEXTAUTH_URL` to your production domain.
- Configure Google OAuth to whitelist the callback URL (`/api/auth/callback/google`).
- Run `npx prisma migrate deploy` during deployment to keep the database schema in sync.
- The app works offline for cached routes and assets; ensure your hosting supports serving `sw.js` at the root.

Enjoy streamlined badminton academy management! 🏸
