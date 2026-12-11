# The Base — Architecture & Design

## Chosen direction

Three directions were considered: Swiss Editorial Archive (0.07), Quiet Brutalist Index (0.04), and Library Reading Room (0.03). The selected direction is **Swiss Editorial Archive**.

### Design movement
A contemporary Swiss editorial archive: precise rules, warm neutral paper tones, compact typography, and generous but intentional white space.

### Core principles
- Information hierarchy before decoration.
- Calm contrast and thin rules instead of heavy shadows.
- Every action should reveal or organize useful material.
- Public browsing stays light; administration stays practical.

### Color philosophy
The palette is based on weathered sage-grey paper with deep graphite ink. A muted rust accent marks focus, action, and state without turning the interface into a colorful SaaS product. Surfaces are only slightly lighter than the background so hierarchy comes from spacing, borders, and typography.

### Layout paradigm
A rule-based archive: a narrow page rail, a compact header, a filter shelf, and a fluid resource field. The admin uses a slim left index on desktop and a drawer on small screens.

### Signature elements
1. Small uppercase section labels paired with hairline dividers.
2. 16:9 resource images with restrained captions and dense tag rows.
3. Rust-colored focus markers used sparingly for primary actions and active states.

### Interaction philosophy
Interactions are immediate and legible. Search and filters update the archive without a page transition; destructive actions require a clear confirmation; admin forms show the public card while editing. Motion is subtle, respects reduced-motion preferences, and never competes with the content.

### Typography system
Geist is the sole typeface. Large headings are compact and slightly tracked; body copy is quiet and readable; labels are small, uppercase, and letter-spaced. No decorative display font is used.

### Brand essence
A personal index of useful things for curious people who value signal over noise. Personality: considered, useful, quietly opinionated.

### Brand voice
Microcopy is concise, direct, and editorial. Example lines: “A curated collection of useful resources.” and “Keep the useful things close.”

### Wordmark & logo
The wordmark is the exact text “The Base”, set in a custom typographic lockup with a slight optical tightening and no symbol.

### Signature brand color
Muted rust `#9b634f` — a quiet bookmark color that is ownable without becoming bright.

## Technical architecture

- React + TypeScript + Vite with route-driven UI.
- `src/types` owns domain types and validation shapes.
- `src/services/repositories` owns all local persistence and query operations.
- `src/services/storage` owns IndexedDB image blobs and object URL resolution.
- `src/services/metadata` owns URL detection and future server-side metadata seams.
- `src/services/auth` owns the development-only adapter and session state.
- `src/context` exposes domain operations to UI components; components never access localStorage directly.
- `src/components` contains reusable visual primitives and feature UI.
- `src/pages` contains route-level composition.

The app now includes both providers. `src/services/repositories/provider.ts` selects the local provider or `supabaseRepository` when the two Supabase environment values are present. `authProvider.ts` selects Supabase Auth or the development adapter, and `storageProvider.ts` selects Supabase Storage or IndexedDB. The metadata adapter intentionally remains mock-based until a server-side endpoint or Edge Function can fetch Open Graph metadata without browser CORS assumptions.
