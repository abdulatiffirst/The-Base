# The Base

The Base is a React + TypeScript resource library with a public archive and a protected administrator panel. It now supports two interchangeable persistence modes:

- **Supabase mode** when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured.
- **Local demo mode** when those values are empty.

The UI does not change between modes. The provider, authentication adapter, repository, and storage service are selected automatically from the environment.

## Windows + npm quick start

Install the current Node.js LTS release from <https://nodejs.org/>. Then open PowerShell in the project folder:

```powershell
cd C:\path\to\thebase
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:3000`.

For local demo mode, leave the Supabase values empty and use the credentials in `.env.local`:

```env
VITE_DEV_ADMIN_EMAIL=admin@thebase.local
VITE_DEV_ADMIN_PASSWORD=base-library
```

## Connect Supabase

### 1. Create a Supabase project

Create a project at <https://supabase.com/dashboard>. In the project dashboard, open **SQL Editor**, create a new query, copy the complete contents of [`supabase/schema.sql`](./supabase/schema.sql), and run it.

The schema creates the resource, tag, resource type, and resource-tag join tables. It also creates seed resource types and tags, enables Row Level Security, and creates the `resource-images` Storage bucket with policies for public reads and authenticated uploads.

### 2. Create the administrator

In Supabase Dashboard, open **Authentication → Users → Add user**. Create the administrator’s email and password. The app uses Supabase Auth email/password login; there is no public registration screen.

The included SQL policies permit authenticated users to manage the admin data. If your Supabase project will have more than one authenticated user, tighten the policies to a specific admin role or allow-list before deployment.

### 3. Add the browser-safe environment values

In `.env.local`, set the project URL and anon key from **Project Settings → API**:

```env
VITE_DEV_ADMIN_EMAIL=
VITE_DEV_ADMIN_PASSWORD=
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_SUPABASE_IMAGE_BUCKET=resource-images
```

Only use the public anon key in the frontend. Never put the Supabase service-role key in `.env.local`, source files, or Git.

Restart Vite after changing `.env.local`:

```powershell
npm run dev
```

When both Supabase values are present, the app automatically uses Supabase Auth, Postgres, and Storage. No source-code switch is required.

## npm commands

```powershell
npm install
npm run dev
npm run lint
npm test
npm run build
```

The repository also contains pnpm metadata for the managed Manus project, but Windows users can use npm and `package-lock.json` normally.

## How the integration is structured

`src/services/repositories/provider.ts` selects the data provider. `localRepository.ts` remains the local implementation, while `supabaseRepository.ts` maps the Supabase tables and `resource_tags` join table into the app’s domain model. `authProvider.ts` selects Supabase Auth or the development adapter. `storageProvider.ts` selects Supabase Storage or IndexedDB for images. Components only use `AppContext`; they do not read localStorage or call Supabase directly.

The public catalog loads the full provider state and keeps title search, tag filtering, type filtering, and sorting in the browser. This is appropriate for a personal resource library. For a much larger collection, move filtering and pagination into Supabase queries or an RPC without changing the visual components.

## Local fallback and persistence

If Supabase variables are empty, resource metadata is stored under a versioned localStorage key and uploaded image blobs are stored in IndexedDB. Demo data seeds only when the local store is empty. Supabase mode does not seed demo resources automatically; run the provided SQL first, then create resources through the admin panel.

Metadata detection remains mock-based. It recognizes common YouTube URLs and derives a safe title/favicon suggestion. Reliable Open Graph metadata retrieval should move to a server-side endpoint or Supabase Edge Function later because browser-side scraping is constrained by CORS.

## Production security checklist

The frontend only needs the Supabase URL and anon key. Keep RLS enabled, replace broad authenticated policies with an explicit admin authorization strategy if more than one user can sign in, validate uploads and URLs server-side, restrict Storage policies, add rate limiting and audit logging, and move metadata detection to a trusted server-side function. Review all policies before publishing.
