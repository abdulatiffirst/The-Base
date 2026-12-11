# The Base — Product Requirements

The Base is an English-language resource library with a public catalog and a private, single-administrator development panel. It is Swiss/editorial, uses Geist, muted neutral tones, thin borders, restrained radii, and no gradients or decorative noise.

## Public library
- Route `/` shows a minimal wordmark header, small Admin link, understated intro copy, search, dynamic resource type filters, popular tags plus a multi-select All tags control, sort control, responsive resource cards, and infinite loading in batches of 20.
- Public results include only `isPublic` resources. Search is case-insensitive title search and works with type, tags (OR within selected tags), and sorting (AND across filter groups).
- Cards contain only image, title, type, and tags; clicking opens the original URL in a new tab with safe rel attributes.
- Public states include loading, no resources, no matches, end of results, and image fallback.

## Admin
- Protected routes redirect unauthenticated visitors to `/admin/login`. The login is explicitly development-only and uses environment-provided credentials.
- Admin shell has Resources, Tags, Resource Types, View public library, and Logout. Desktop uses a slim sidebar; mobile uses a closeable drawer.
- Resource management supports All/Public/Private filters, add/edit/delete, delete confirmation, visibility, dynamic type and tag data, and graceful empty/error states.
- Add and Edit use one full-page form with URL, title, type, tags, image, visibility, save state, validation, mock metadata detection, unsaved-change warning, and a live preview below the form.
- Tags support list/search/create/rename/delete with confirmation and association counts. Types support create/rename/icon selection/delete only when unused, with usage counts.

## Persistence and integration seams
- Demo data seeds only when the local store is empty and persists through reloads.
- Metadata and image storage are abstractions. Image blobs use IndexedDB in local mode or Supabase Storage when configured. Resource metadata uses localStorage in local mode or Supabase Postgres through the included provider. Supabase Auth, RLS schema, and Storage policies are provided in `supabase/schema.sql`.
- All local data access flows through services/repositories; UI never reads or writes localStorage directly.
- `.env.example`, README, Supabase integration notes, and production security requirements are included.
