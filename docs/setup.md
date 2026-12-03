# Set up RetroVault

RetroVault is a private, single-account library for links. It stores the URL, title, notes, categories, tags, favorites, archive state, and queue completion. It does not fetch page contents or create user accounts from the app.

## 1. Create the Supabase project

Create a Supabase project and keep the database password in a password manager. In the Supabase dashboard, open **SQL Editor**, paste the contents of [`supabase/migrations/202612030001_create_vault.sql`](../supabase/migrations/202612030001_create_vault.sql), and run it.

For a new project, run these migrations in order, once each, in SQL Editor:

1. [`202612030001_create_vault.sql`](../supabase/migrations/202612030001_create_vault.sql) creates the core tables, indexes, default-category function, and owner-only Row Level Security policies.
2. [`202612030002_add_tags_favorites_archive.sql`](../supabase/migrations/202612030002_add_tags_favorites_archive.sql) adds tags, favorites, archive state, and their owner-only policies.
3. [`20261203000300_pin_categories.sql`](../supabase/migrations/20261203000300_pin_categories.sql) adds pinned categories.

If the first two migrations are already applied, run only the third migration to enable pinned categories. Do not rerun migrations that are already applied. Review each SQL result before continuing.

## 2. Provision the one account

In **Authentication → Users**, create the email/password account you will use for the vault. Do not enable public sign-ups. RetroVault has no sign-up screen, and Supabase Auth is configured with sign-up disabled for local development.

For a hosted project, also disable new user sign-ups in the project's Supabase Auth settings. The local `supabase/config.toml` setting does not change the hosted project's setting.

In **Authentication → URL Configuration**:

- Set the Site URL to the app's origin, such as `http://localhost:5173/` during local development.
- Add the exact local app URL to the redirect allow list. For a deployed app, add its exact HTTPS URL as well.
- Keep password recovery enabled for the account's email provider.

RetroVault returns password-reset links to the current app URL. If the app is served below a path, allow that full URL too.

## 3. Configure local environment

Copy `.env.example` to `.env.local`. From the Supabase dashboard's **Project Settings → API**, copy the Project URL and the **anon/public** key into the matching variables:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-project-anon-key
```

The browser uses the public anon key with the signed-in user's session. Never put a service-role key, database password, or secret key in a `VITE_` variable or commit it to Git. `.env.local` is ignored by Git.

## 4. Run RetroVault

Use Node.js 22.12 or later, then run:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite and sign in with the provisioned account. The first authenticated visit creates Watch Later, Read Later, GitHub Repos, and AI Skills. Add collections from the sidebar or while saving a resource. Add tags from the sidebar or while saving a resource.

Useful development commands:

```sh
npm run test -- --run
npm run lint
npm run build
```

The SQL policy tests are under `supabase/tests`. In an environment with the Supabase CLI and Docker available, run `supabase db reset` followed by `supabase test db` against a local development project before deploying schema changes.

## 5. Deploy to Vercel

In the Vercel project settings, add these environment variables for each environment you deploy (Production, and Preview if you use preview deployments):

```text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

Use the Supabase project URL and anon/public key described above. Do not use a service-role or secret key. Redeploy after changing environment variables.

In Supabase **Authentication → URL Configuration**, set the Site URL to your production origin, for example `https://your-project.vercel.app/`, and add the exact production URL to the redirect allow list. Keep `http://localhost:5173/` in the allow list for local password recovery. If you use a custom domain or Vercel preview URLs for testing password recovery, add only the exact URLs you need.

## Privacy checks

- Use one provisioned account and keep sign-up disabled.
- Do not share the anon key as a secret; access relies on authentication and the database RLS policies.
- Never expose the service-role key in the browser.
- Keep the app URL and redirect allow list limited to the URLs you use.
- If you change the migration, run the SQL policy suite and confirm the account can read and change its own rows while another test account cannot access them.
