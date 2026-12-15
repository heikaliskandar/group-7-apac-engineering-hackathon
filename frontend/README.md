# Claims Express: Frontend

Next.js (App Router) + React + TypeScript + Tailwind CSS. For the product overview, status flow and API contract, see the [root README](../README.md).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Demo sign-in, password `password` for everyone:

| Username   | Who                          | Try this                                                     |
| ---------- | ---------------------------- | ------------------------------------------------------------ |
| `sam`      | Customer (Sam Tan)           | CLM-1001 is waiting for Sam's answer. Report a new incident. |
| `officer1` | Claims officer (Aina Rahman) | Take on a new claim, request info, approve or reject.        |
| `officer2` | Claims officer (Daniel Lim)  | Open CLM-1007: only Aina can decide it.                      |

Also `priya`, `ahmad` and `mei` (customers). Open the customer and the officer in two browser windows (one normal, one private) to watch a claim move in both.

| Command                           | What it does                           |
| --------------------------------- | -------------------------------------- |
| `npm run dev`                     | Dev server with hot reload             |
| `npm run build` / `npm start`     | Production build / serve it            |
| `npm run lint`                    | ESLint                                 |
| `npm run typecheck`               | TypeScript, no output files            |
| `npm test` / `npm run test:watch` | Vitest + React Testing Library         |
| `npm run format`                  | Prettier (also sorts Tailwind classes) |

**Before you push:** `npm run lint && npm run typecheck && npm test && npm run build`. CI runs lint, test and build on every push.

## Where things go

```
app/                          Routes. One folder per URL; page.tsx only renders a component.
  page.tsx                    /                      Sign in
  claims/layout.tsx           (customer shell: sidebar, sign-in check)
  claims/page.tsx             /claims                My claims
  claims/new/page.tsx         /claims/new            Report an incident (with documents)
  claims/[id]/page.tsx        /claims/:id            Claim tracker + reply to info requests
  officer/layout.tsx          (officer shell)
  officer/page.tsx            /officer               Claims queue, most urgent first
  officer/claims/[id]/page.tsx /officer/claims/:id   Claim detail: take on, request info, approve, reject
  officer/users/page.tsx      /officer/users         Users and open-claim workload
components/
  ui/                         Generic building blocks, no business logic: Button, Card, Modal, Tabs…
  claims/                     Claim pieces used by both customers and officers: table, tracker, history…
  customer/  officer/  users/ Page-level components for each area
  home/  layout/  brand/  theme/
hooks/                        React hooks: use-claims (data), use-current-user, use-users, use-now…
lib/
  api/                        THE API: types.ts (contract), index.ts (`api`), mock/ (in-browser backend)
  claims/                     Domain rules: workflow.ts (status flow), urgency.ts, documents.ts, labels.ts
  auth/  users/               Sign-in, session, user types
public/images/                Static images
```

**Rule of thumb:** a component used by one page lives in its area folder (`components/officer/`). Move it to `components/claims/` or `components/ui/` only when a second area needs it.

## Data: mock or real backend

Pages use the hooks in `hooks/use-claims.ts`, which call `api` from `lib/api/index.ts`. That is one of two implementations of the `Api` interface in `lib/api/types.ts`:

- **Mock (the default):** `lib/api/mock/` plays the backend in the browser, with the same rules (409 for a status change that isn't allowed, 404 for someone else's claim, 400 for a missing reason). Data is saved in `localStorage`, so a customer and an officer in two windows see the same claims.
- **Real backend:** set `NEXT_PUBLIC_API_MODE=http` (and `NEXT_PUBLIC_API_URL` if the API isn't on `http://localhost:8000`) in `.env.local`, then restart `npm run dev`. `lib/api/http-api.ts` calls the endpoints in `backend/README.md`.
  - **Sign-in:** `POST /auth/login` gives a session token, sent as `Authorization: Bearer`. When it expires (8 hours), the app signs out and goes back to the sign-in page. Every demo account's password is `password`.
  - **Photos:** picked in the wizard, then sent to `POST /claims/:id/photos` right after the claim is saved. JPG, PNG or WebP, up to 5 MB each.
  - **Officers:** the queue (`GET /claims`), taking a claim on (`/assign`), asking for information, approving and rejecting (`/transition`, assigned officer only), their profile and the users list all use the backend.
  - **Not in the backend yet:** saving profile edits shows a "not available yet" message.

## Conventions

- **Files and folders:** always `kebab-case`: `sign-in-form.tsx`, `use-typewriter.ts`, `components/home/`. Tests and configs keep their extra extension: `sign-in.test.ts`. `npm run lint` fails on anything else, e.g. `SignInForm.tsx` or `components/Home/`. Route folders in `app/` may also use Next.js syntax: `[id]`, `(group)`.
- **Components:** `PascalCase` names with named exports (`export function SignInForm` in `sign-in-form.tsx`). Pages are the exception: Next.js requires `export default`.
- **Server first:** components are Server Components unless they need state, effects or event handlers. Only then add `"use client"` at the top, and keep that component small.
- **Colours and spacing:** use the token utilities (`bg-surface`, `text-muted`, `border-line`, `rounded-card`, `shadow-card`), never hex values. To change a colour, edit `app/globals.css`. Light and dark mode both follow automatically.
- **Copy and URLs:** product wording lives in `lib/site.ts` (`SITE`), paths in `ROUTES`. Don't hard-code `"/officer"` in a component.
- **Forms:** React Hook Form + a Zod schema next to the logic that uses it (see `lib/auth/sign-in.ts`). Every input has a `<label>`; errors use `aria-invalid` + `aria-describedby`.
- **Tests:** put `thing.test.ts(x)` next to `thing.ts(x)`. Test what the user sees (labels, roles, text), not implementation details.
- **Class names:** combine them with `cn()` from `lib/cn.ts`. Prettier sorts Tailwind classes for you.

## Next.js 16 notes

- **Cache Components is on.** Pages are prerendered, so don't read the current time or random values during render (`new Date()`, `Math.random()`). Use `useNow()` (it returns `null` on the server) or a config value.
- **Reading the URL** (`useParams`, `usePathname`) on a page with `[id]` in it needs a `<Suspense>` boundary around that component. See `app/claims/[id]/page.tsx`.
- **Images:** `priority` is deprecated. For the main above-the-fold image, use `loading="eager"` + `fetchPriority="high"`.
- The docs for the installed version are in `node_modules/next/dist/docs/`. Check them before using an API you remember from older Next.js versions.

## Status

- [x] Homepage / sign in (design ported from our take-home assessment), light and dark mode, responsive
- [x] App shell: sidebar per role, sign-in check, mobile menu
- [x] Report an incident with document upload (`/claims/new`)
- [x] My claims and claim tracker, reply to info requests (`/claims`, `/claims/[id]`)
- [x] Officer queue sorted by urgency, with stats for open, unassigned and stuck claims (`/officer`)
- [x] Approval workflow: take on, request info, approve, reject, each with a reason (`/officer/claims/[id]`)
- [x] Users and workload (`/officer/users`)
- [x] Bonus, mocked: AI priority and summary (`lib/claims/urgency.ts`), stuck-claims count
- [x] Real backend for the customer side (`NEXT_PUBLIC_API_MODE=http`): sign-in, claims, photos, replies, withdraw
- [x] Officer side on the real backend: queue, take on, request info, approve, reject, users list
- [ ] Bonus: notifications when a status changes
