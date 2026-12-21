# ECOTRACK

Smart waste management platform for Jasaan LGU — built with **Next.js** and **Supabase**.

## Features

- Landing page matching the ECOTRACK design (hero, stats, services, login modal)
- Supabase authentication (Administrator Login)
- Live stats from Supabase (`site_metrics`, `feature_cards`)
- Protected dashboard route

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

The **service role key** is required for User Management to create login accounts with passwords. Find it in Supabase Dashboard → **Settings** → **API** → `service_role` (keep this secret; never expose it in client code).

### 3. Set up the database

Open the [Supabase SQL Editor](https://supabase.com/dashboard) and run `supabase/schema.sql`, followed by `supabase/users.sql` and `supabase/push-notifications.sql`. These scripts create the tables, RLS policies, seed data, signup trigger, and push event queue. Then run `supabase/monthly-collection-reports.sql`, `supabase/driver-garbage-collections.sql`, and `supabase/driver-collection-reporting.sql` to enable driver-submitted sack/kg totals in the admin Collection Report. Each schedule can have separate Input Collection and Calculate Collection records; only Input Collection contributes to the daily report totals. Run `supabase/vehicles.sql` and `supabase/vehicle-operations.sql` for the fleet, GPS odometer tracking, driver maintenance requests, vehicle photos, maintenance schedules/history, and driver access to vehicles on their own requests. Re-run `supabase/vehicle-operations.sql` on existing projects to add preferred maintenance month, vehicle photo storage, maintenance record tables, schedule-based vehicle access and maintenance requests, and schedule-selected odometer tracking. Vehicle-to-driver selection is managed on collection schedules; the driver's Manage Vehicle view uses their current or next scheduled vehicle. For immediate push delivery, deploy `supabase/functions/send-push` and configure the Database Webhook as described at the top of `supabase/push-notifications.sql`.

Run `supabase/landing-metrics.sql` after the route and collection schedule tables exist. It enables the public landing page to show live, aggregated route count, ongoing collection count, and route distance without exposing schedule details. Run `supabase/complaint-attachments.sql` to create the public complaint photo bucket and storage policies used by the web admin and resident app.

### 4. Create an admin user

**Option A — User Management page (recommended):** After running `supabase/users.sql` and setting `SUPABASE_SERVICE_ROLE_KEY`, use **Dashboard → User Management → Add New User**. The password you set there becomes the user's login password.

**Option B — Supabase Dashboard:** In **Authentication** → **Users**, create a user with email and password.  
For username-only login in the app, use email format: `yourusername@ecotrack.local`

### Resetting the project to one admin

`npm run reset:admin` performs a read-only preview by default. It requires `SUPABASE_DB_URL`, the Supabase URL, and the service-role key in the ignored `.env.local` file. `ADMIN_RESET_PASSWORD` is required only when applying the reset. Get the database connection string from Supabase Dashboard → **Settings** → **Database**. If the project reference cannot be inferred from a custom database host, also set `SUPABASE_PROJECT_REF` and `SUPABASE_DB_PROJECT_REF`.

The reset preserves the database schema and creates or updates `admin@ecotrack.com`, then deletes other Auth users, all rows in public application tables, and all uploaded Storage objects. Back up the project first. To apply, provide the exact project reference shown in the Supabase project URL:

```bash
npm run reset:admin -- --apply --confirm-project-ref your-project-ref
```

The script does not store the admin password in source control. Keep the `.env.local` password value private and change the default password after the reset.

For a manual SQL reset, keep `admin@ecotrack.com` in **Authentication → Users** and confirm its email. Run `supabase/reset-database.sql` first; it clears public tables and rebuilds the admin's profile and directory row, removing public foreign-key references that can block Auth deletion. Then empty Storage buckets in **Storage** and delete the non-admin Auth users from **Authentication → Users**. The SQL does not create/delete Auth users or change passwords; deleting `storage.objects` rows directly does not safely remove uploaded files.

### Password recovery setup

In Supabase Dashboard → **Authentication** → **Emails** → **Reset Password**, use
`{{ .ConfirmationURL }}` as the reset link in the email template. Users open that link to verify
their recovery session, then choose a new password in the website or mobile app. Add the web
callback URL (for example, `http://localhost:3000/auth/callback?next=/reset-password` and your
production equivalent) and `ecotrack://reset-password` to **Authentication** → **URL
Configuration** → **Redirect URLs**. Configure a production SMTP provider in Supabase for
dependable email delivery.

#### Configure Mailgun SMTP for web and mobile

Both clients send recovery requests through Supabase Auth, so configure Mailgun once in the
Supabase project; do not call Mailgun from browser or mobile code or put Mailgun credentials in
app environment variables.

1. In Mailgun, verify a sending domain and publish the DNS records Mailgun requires for sending.
   A sandbox domain can only deliver to authorized recipients.
2. Open that domain's **SMTP Credentials** in Mailgun and use its SMTP username and password.
   These are not the Mailgun API key.
3. In Supabase Dashboard → **Authentication** → **SMTP Settings**, enable custom SMTP and set:
   - Host: `smtp.mailgun.org` (US) or `smtp.eu.mailgun.org` (EU)
   - Port: `587` (STARTTLS)
   - Username and password: the Mailgun SMTP credentials for the verified domain
   - Sender email: an address on that verified domain (for example, `no-reply@your-domain`)
   - Sender name: `ECOTRACK`
4. Save the settings and test password recovery with an address outside your Supabase organization.
   If sending fails, check Supabase **Authentication Logs** and Mailgun's sending logs for the
   SMTP rejection or domain status.

See the [Supabase custom SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp) and
[Mailgun SMTP guide](https://documentation.mailgun.com/docs/mailgun/user-manual/sending-messages/send-smtp).

### 5. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Mobile App (Expo)

The `mobile/` folder contains the ECOTRACK resident & driver app (Expo + React Native), connected to the same Supabase project.

```bash
cd mobile
npm install
cp .env.example .env   # add same Supabase URL + anon key as web
npm start
```

See `mobile/README.md` for details.

## Project Structure

```
src/
├── app/              # Next.js App Router pages
├── components/       # UI components (Navbar, Hero, Login modal, etc.)
├── lib/supabase/     # Supabase client utilities
└── types/            # TypeScript types
supabase/
└── schema.sql        # Database schema + seed data
```

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS v4
- Supabase (Auth + PostgreSQL)
- Lucide React icons
