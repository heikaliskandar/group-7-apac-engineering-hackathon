# Claims Express: Frontend

Next.js (App Router) + React + TypeScript + Tailwind CSS. For the product overview, status flow and API contract, see the [root README](../README.md).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Demo sign-in: `sam` (customer) or `officer1` (claims officer), password `password`.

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
app/                    Routes. One folder per URL; keep page.tsx thin, mostly composing components.
  page.tsx              /            Sign in (homepage)
  claims/new/page.tsx   /claims/new  Report an incident (placeholder)
  officer/page.tsx      /officer     Claims queue (placeholder)
  layout.tsx            Fonts, metadata, theme provider
  globals.css           Design tokens + Tailwind theme. The only place with raw colours.
components/
  ui/                   Generic building blocks with no business logic: Button, Input, FormField
  home/                 Used only by the homepage
  brand/ theme/ layout/ Logo, dark-mode toggle, shared page shells
hooks/                  Reusable React hooks (use-*.ts)
lib/                    Non-UI code: site config and routes, auth, (soon) API client and types
public/images/          Static images
```

**Rule of thumb:** a component used by one page lives in `components/<page>/`. Move it to `components/ui/` only when a second page needs it.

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

- **Cache Components is on.** Pages are prerendered, so don't read the current time or random values during render (`new Date()`, `Math.random()`). Put them in a config value, an effect, or a component wrapped in `<Suspense>`.
- **Images:** `priority` is deprecated. For the main above-the-fold image, use `loading="eager"` + `fetchPriority="high"`.
- The docs for the installed version are in `node_modules/next/dist/docs/`. Check them before using an API you remember from older Next.js versions.

## Status

- [x] Homepage / sign in (design ported from our take-home assessment), light and dark mode, responsive
- [ ] Report an incident (`/claims/new`)
- [ ] Claim tracker (`/claims/[id]`)
- [ ] Officer queue and claim detail (`/officer`, `/officer/claims/[id]`)
- [ ] Replace mock sign-in (`lib/auth/sign-in.ts`) with the backend auth endpoint
