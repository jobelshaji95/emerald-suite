# Emerald Suites — Session Handoff

## Last Updated
2026-03-08 — end of session (Prompt 5 complete)

## Build Progress
| Prompt | Title | Status |
|---|---|---|
| 1 | Project Setup & Configuration | ✅ Done |
| 2 | Database Schema & Seed Data | ✅ Done |
| 3 | Authentication | ✅ Done |
| 4 | Design System & UI Components | ✅ Done |
| 5 | Homepage | ✅ Done |
| 6 | Properties & Property Detail | ⬜ Not started |
| 7 | Room Detail + Booking Panel | ⬜ Not started |
| 8 | Booking APIs + Razorpay + Emails | ⬜ Not started |
| 9 | Admin Dashboard | ⬜ Not started |
| 10 | Admin Properties & Rooms | ⬜ Not started |
| 11 | Polish (animations, mobile, a11y) | ⬜ Not started |
| 12 | Deployment & Go-Live | ⬜ Not started |

## Currently On
**Prompt 6 of 12 — Properties & Property Detail**

## Last Completed Step
**Prompt 5 — Homepage complete.**
- Full-viewport cinematic hero (`HeroSection`) with Framer Motion stagger entrance
- Glass search bar (`SearchBar`) — date picker popover + guest selector, `router.push` to `/properties?checkIn=...`
- Asymmetric 12-col property grid (`PropertiesSection` + `PropertyCard`) with `useInView` scroll entrance
- Features bar (`FeaturesBar`) — 4 icons, emerald borders, stagger
- Auto-rotating testimonials carousel (`TestimonialsSection`) — `AnimatePresence mode="wait"`, dots
- CTA banner (`CtaBanner`) — emerald dark bg, SVG grain texture, radial glow
- `lib/data/homepage.ts` — `PropertyWithRooms` type, mock data matching seed, `getHomepageProperties()` with DB fallback
- `app/(customer)/layout.tsx` — Navbar + Footer shell for customer route group
- `app/page.tsx` overwrites Next.js default placeholder

## Pending / Next Action
**Start Prompt 6 — Properties listing page + individual property detail.**
- `/properties` — filter sidebar (city, room type, price range, guests), property grid, URL-synced params
- `/properties/[slug]` — hero gallery (`ImageGallery`), amenities, room cards with booking panel

## Known Issues / Blockers
- **DATABASE_URL not set** — no Supabase project created yet. All pages fall back to mock/seed data gracefully.
- **NEXTAUTH_SECRET not set** — sign-in page renders but OAuth flow will fail until env vars are configured.
- **Google OAuth not configured** — `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` missing; sign-in button present but non-functional.
- **Razorpay, Resend, Cloudinary** — keys not set; not needed until Prompts 8+.
- `prisma migrate dev` has not been run — DB schema not applied to any live DB yet.

## Env Vars Status
- [ ] `DATABASE_URL` — create Supabase project, copy connection string
- [ ] `NEXTAUTH_SECRET` — run `openssl rand -base64 32`
- [ ] `NEXTAUTH_URL` — `http://localhost:3000` for dev
- [ ] `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — Google Cloud Console OAuth 2.0 app
- [ ] `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — needed for Prompt 8
- [ ] `NEXT_PUBLIC_RAZORPAY_KEY_ID` — public key for client-side Razorpay
- [ ] `RESEND_API_KEY` — needed for Prompt 8 (email confirmations)
- [ ] `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` — needed for Prompt 10 (admin image upload)

## Architecture Decisions Made
- **Tailwind v4** — no `tailwind.config.ts`; all tokens in `app/globals.css` `@theme inline {}`
- **NextAuth v4** (`next-auth@4.24.13`) — NOT v5; uses `authOptions` + `withAuth` middleware pattern
- **Prisma 5.22.0** — downgraded from v7 (which removed `url` from datasource)
- **Route groups** — `app/(customer)/` for public pages, `app/(admin)/` for admin
- **Homepage at `app/page.tsx`** — not `app/(customer)/page.tsx` to avoid route conflict (both map to `/`)
- **`rounded-[2px]`** everywhere — 2px sharp radius enforced across all components
- **No box-shadow** — emerald glow via `[box-shadow:0_0_0_1px_rgba(82,183,136,0.4)]` Tailwind arbitrary
- **Framer Motion bezier ease** — must be typed as `[number, number, number, number]` in v12

## Key Files Reference
| File | Purpose |
|---|---|
| `app/globals.css` | Tailwind v4 design tokens + shimmer keyframe |
| `lib/prisma.ts` | Singleton PrismaClient |
| `lib/auth.ts` | NextAuth v4 config (Google + email providers) |
| `lib/auth-helpers.ts` | `requireAuth()`, `requireAdmin()` server helpers |
| `lib/utils.ts` | `formatCurrency()`, `formatDate()`, `calculateNights()` |
| `lib/data/homepage.ts` | `PropertyWithRooms` type, mock data, `getHomepageProperties()` |
| `middleware.ts` | `withAuth` — protects `/account/*` and `/admin/*` |
| `prisma/schema.prisma` | Full DB schema (Property → Room → Booking → User) |
| `prisma/seed.ts` | 3 properties, 12 rooms, 1 admin user |
| `components/ui/` | Button, Card, Badge, Input, Skeleton, ImageGallery, DateRangePicker, GuestSelector |
| `components/layout/` | Navbar (scroll-aware, mobile slide-in), Footer (3-col dark) |
| `components/home/` | HeroSection, SearchBar, PropertyCard, PropertiesSection, FeaturesBar, TestimonialsSection, CtaBanner |
| `.claude/launch.json` | Dev server: `node node_modules/next/dist/bin/next dev` on port 3000 |

## Notes for Next Session
- Mock data in `lib/data/homepage.ts` matches `prisma/seed.ts` exactly — same Unsplash URLs, same prices. Once DB is live and seeded, `getHomepageProperties()` will return real data automatically.
- `app/(customer)/layout.tsx` provides Navbar + Footer for all future customer pages in that route group — no need to import them individually.
- `ImageGallery` component is ready for use on property detail pages.
- `DateRangePicker` and `GuestSelector` are ready for the booking panel.
