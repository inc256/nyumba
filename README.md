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

   The committed `supabase/config.toml` enables local email verification and redirects confirmation links to the Vite app. `db reset` applies `supabase/migrations/20261221170000_initial_schema.sql` to the local Supabase database only. Do not point this local setup at a production project.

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

## Accounts and access

- Public signup offers tenant and landlord roles only. Supabase creates a tenant profile by default; landlord signup creates a `pending` profile. Landlord routes and database operations remain unavailable until a developer approves that account.
- Enable email confirmation in the local Supabase Auth settings. A tenant can link their account only after email verification. The link operation matches that verified email to exactly one active, unlinked tenancy; it accepts no tenant or landlord ID from the browser.
- The initial developer signs up or signs in with `mubarakluutu20@gmail.com`, verifies that email, and uses **Bootstrap initial developer**. A TanStack Start server function verifies the user and calls a one-time Postgres function that independently checks the exact verified account and prevents a second bootstrap. No service-role key is used.
- Developers can approve or reject pending landlord applications at `/developer`. Tenants can link a tenancy and view only their own account at `/tenant`. Approved landlords retain the portfolio workflows at the existing routes.
- The migration defines RLS policies and database checks for landlord ownership, tenant linking, payments, charges, approval, and role changes. The UI checks are supplemental and are not the authorization boundary.

## Validation

Run focused tests and a production build:

```sh
npm test
npm run build
```

No migration has been applied to a remote or production database as part of this work.
