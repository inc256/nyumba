# Nyumba

Nyumba is a rental portfolio manager built with TanStack Start, React, and Supabase Auth/Postgres. Properties, buildings, rooms, tenancies, charges, and payment records are stored in Supabase; access is enforced by Postgres Row Level Security. Payment records do not initiate or process transfers.

## Local setup

1. Install Node.js and npm, then install the project dependencies:

   ```sh
   npm install
   ```

2. Install the [Supabase CLI](https://supabase.com/docs/guides/cli) and start its local services from this repository:

   ```sh
   npx supabase start
   npx supabase db reset
   ```

   The committed `supabase/config.toml` enables local email verification and redirects confirmation links to the Vite app. `db reset` applies all migration files to the local Supabase database only. Do not point this local setup at a production project.
   For an existing Supabase project, apply `20261221214200_rent_due_date_and_optional_payment_reference.sql` through its normal reviewed migration process before deploying this code. It derives due dates from each tenancy start day and allows payment references to be null.
   For an existing development database, apply the additive migration `supabase/migrations/20261221200000_role_requests_and_developer_landlord.sql` through that project's reviewed migration workflow before using the new approvals. This change has not applied it to any remote database.

3. Copy `.env.example` to `.env`. Fill in the local Supabase API URL and publishable anon key printed by `npx supabase status`:

   ```env
   VITE_SUPABASE_URL=
   VITE_SUPABASE_ANON_KEY=
   ```

   These are public client settings. Do not put a Supabase service-role key in the browser or in `.env` values used by Vite. Open the local Inbucket URL printed by `npx supabase status` to retrieve signup confirmation emails.

4. Start Nyumba:

   ```sh
   npm run dev
   ```

   Vite prints the local URL; with this configuration it is `http://127.0.0.1:3000/`.

## Deploy to Vercel

1. Import this repository into Vercel with the repository root as the project root. Use `npm run build` as the build command and leave the output directory unset; Nitro writes Vercel's deployment output to `.vercel/output`.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Vercel project's Environment Variables for each environment you deploy. These are public client settings; never add a Supabase service-role key.
3. In Supabase Auth URL Configuration, set the deployed app URL as the Site URL and add your Vercel deployment URLs to the Redirect URLs allowlist so email confirmation and password recovery links can return to the app.
4. Deploy. The Vercel Nitro preset targets the Node.js 22 runtime.

## Install Nyumba

Nyumba can be installed from supported browsers using the browser's **Install app** or **Add to Home Screen** option. The service worker caches only built assets under `/assets/`; authentication, pages, and rental data require a network connection and are not cached offline.

## Accounts and access

- Public signup offers tenant and landlord roles only. Supabase creates a tenant profile by default; landlord signup creates a `pending` profile. Landlord routes and database operations remain unavailable until a developer approves that account.
- Signed-in users can submit a developer access request at `/role-request`; the request does not change their role. Developers can approve or reject both developer requests and landlord applications at `/developer`. Public signup never grants developer access.
- Developers can use both the developer console and landlord workspace. Their rental operations remain limited by RLS to records owned by their own account.
- Monthly rent due dates are calculated from the tenancy start day; month-end start days clamp to the last day of shorter months. Payment references are optional.
- Enable email confirmation in the local Supabase Auth settings. A tenant can link their account only after email verification. The link operation matches that verified email to exactly one active, unlinked tenancy; it accepts no tenant or landlord ID from the browser.
- The initial developer signs up or signs in with `mubarakluutu20@gmail.com`, verifies that email, and uses **Bootstrap initial developer**. A TanStack Start server function verifies the user and calls a one-time Postgres function that independently checks the exact verified account and prevents a second bootstrap. No service-role key is used.
- A row in `profiles` is not an Auth login. Sign in with an account already present in Supabase Auth; its `profiles.id` must match that Auth user's UUID. The local app URL is printed by Vite (currently `http://127.0.0.1:3000/`).
- After approval of a developer access request, the user should sign out and back in to refresh the role in their saved session.
- Tenants can link a tenancy and view only their own account at `/tenant`. Approved landlords retain the portfolio workflows at the existing routes.
- The migration defines RLS policies and database checks for landlord ownership, tenant linking, payments, charges, approval, and role changes. The UI checks are supplemental and are not the authorization boundary.

## Validation

Run focused tests and a production build:

```sh
npm test
npm run build
```

No migration has been applied to a remote or production database as part of this work.
