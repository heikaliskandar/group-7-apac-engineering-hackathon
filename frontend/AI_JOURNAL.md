# Frontend AI Journal

The master record of how AI was used to build the Claims Express frontend: what we asked, what the AI produced, what we changed or rejected, and how we checked it.

**Owner:** Heikal (frontend) · **Started:** 15 Dec 2026 · **Times:** local (UTC+8)

> Add a new entry for each AI session that changes the frontend, using the [template](#entry-template) at the bottom. Prompts are quoted exactly as typed.

---

## At a glance

|                                           |                                                                                                                              |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **AI tool**                               | Claude Code (VS Code extension), model Claude Opus 5.5                                                                       |
| **How it was used**                       | As a pair programmer: reading the brief, proposing the stack, writing code, tests and docs, running checks, and handling git |
| **Who decides**                           | The human. The AI proposes; every stack choice, push and merge was approved by the owner first                               |
| **Sessions so far**                       | 5 (1 in progress)                                                                                                            |
| **Checks the AI must pass before a push** | `npm run lint && npm run typecheck && npm test && npm run build`, run again by CI on every push                              |

### Rules we gave the AI

From [rules.md](../rules.md) (team-wide) and from our own prompts:

1. Work in small steps, and say what changed and how to test it.
2. Keep code simple and readable. No features or abstractions we didn't ask for.
3. Never overwrite working code without saying so first.
4. No secrets in code. `.env*` stays out of git.
5. **Never push to `main`.** Push only to the `heikal` branch. _(saved as a standing rule after session 1)_
6. **No AI co-author line in commits.** _(saved as a standing rule after session 1)_
7. **File and folder names are kebab-case.** _(enforced by ESLint after session 3)_
8. Next.js 16 has breaking changes, so check `node_modules/next/dist/docs/` before using a remembered API ([AGENTS.md](AGENTS.md)).

---

## Session log

| #   | Time  | Goal                                                   | Result                                                              |
| --- | ----- | ------------------------------------------------------ | ------------------------------------------------------------------- |
| 1   | 09:20 | Understand the brief, write the README, set push rules | README + banner pushed to `heikal` (`39d671c`)                      |
| 2   | 09:37 | CI: auto-merge branches into `main` when checks pass   | Workflow live, tested twice (`6a3fc9b`, `cbcb74c`)                  |
| 3   | 09:35 | Homepage: port the take-home sign-in design to Next.js | App scaffolded, 9 tests passing, pushed and auto-merged (`288a4ad`) |
| 4   | 10:08 | Customer and officer modules on mock data              | **In progress**, not committed yet                                  |
| 5   | 10:18 | Create this journal                                    | `frontend/AI_JOURNAL.md`                                            |

---

## Entries

### 1. Understanding the problem and writing the README

**15 Dec 2026, 09:20**

**Prompts**

> understsnd the whole problems now. the stack we will decide later. two person will do backend and one person will do qa. i will do frontend. frontend will use react via nextjs. so most likely the ui we can reuse from previous take home assesment ui using react.

_(with the Problem A: Claims Express brief attached)_

> now add readme. about the stack i will use in readme. readme must follow industry standard like take home assesment have. we will have proper image banner for what stack will use. why we choosing this over this problems. make sure all meet industry standards

> never push code to main, push to my branch called heikal, no claude tracking there as co commit. push now and i will merge manually

**What the AI did**

- Summarised the brief into a customer side and an officer side, and identified the core rule: a **status state machine** where impossible jumps (e.g. `Submitted → Approved`) are blocked and every change is logged.
- Proposed the frontend pages (`/claims/new`, `/claims/[id]`, `/officer`, `/officer/claims/[id]`).
- Wrote the root [README.md](../README.md): banner ([docs/assets/banner.svg](../docs/assets/banner.svg)), problem-to-feature table, status diagram and allowed/blocked transition matrix, tech stack with "why this over the alternatives", architecture diagram, draft API contract, testing strategy and team workflow.
- Pushed to `heikal` only (`39d671c`), with no AI co-author line.

**Human decisions**

- **We fixed:** Next.js + React for the frontend; backend stack left to the backend pair.
- **AI suggested, we accepted:** TypeScript, Tailwind CSS, React Hook Form + Zod, TanStack Query.
- **AI flagged for the team to confirm:** the brief draws the status flow as a straight line, so `Info Requested → In Review` after a customer reply is the AI's reading, not the brief's text.

---

### 2. CI pipeline: auto-merge to `main`

**15 Dec 2026, 09:37** · repo-wide, done by the frontend owner

**Prompts**

> now setup github pipeline like a ci cd or what when people push its automatically merge to the main. do now

> so after this once someone push on their branch name, it will auto merge right?

**What the AI did**

- Added [.github/workflows/auto-merge.yml](../.github/workflows/auto-merge.yml): on a push to any non-`main` branch it checks for conflicts with `main`, runs install, lint, test and build for every folder with a `package.json`, then merges into `main`. Only one merge runs at a time.
- Tested it by pushing to `heikal` twice; both merged (`6a3fc9b`, `cbcb74c`). Bumped the actions to Node 24-compatible versions after GitHub's deprecation warning (`b3c46c1`).

**What didn't work, and what we know**

- The AI first tried having the pipeline open and merge a PR. That needs the repo setting "Allow GitHub Actions to create and approve pull requests", which couldn't be turned on through the API. **So the pipeline merges with git directly and there is no review step.**
- While trying that, the AI briefly changed a GitHub Actions permission on the repo, then changed it back.
- Each teammate must pull `main` into their branch once, so their branch has the workflow file.

---

### 3. Homepage and sign-in (Next.js app scaffold)

**15 Dec 2026, 09:35 to 09:53**

**Prompts**

> so now i want to start with the hompeage first. we can reuse what we have done from take home home asessment but this time using nextjs, import everything now. make sure code writing is clean and readable for everyone and also easy to maintain

> run it now, wanna check in ocal

> also for frontend, please make sure use proper file naming like a kebab-case

> check now what we still dont push now

> yes pull main, commit and push to heikal

**What the AI did**

- Scaffolded Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4 in `frontend/`.
- **Rebuilt, rather than imported, the take-home design.** The AI found the take-home (`chubb-claims-platform`) was Angular, not React, so the components couldn't be copied. It re-created in React: the colour tokens with dark mode, the split layout with the building photo, the typed multilingual greeting, the sign-in form (show/hide password, Caps Lock warning), clickable demo accounts and the accessibility details. Branding changed to "Claims Express".
- Mock sign-in in [lib/auth/sign-in.ts](lib/auth/sign-in.ts): `sam` goes to the customer side and `officer1` to the officer side. Only this file changes when the backend auth is ready.
- Wrote 9 Vitest + React Testing Library tests ([sign-in.test.ts](lib/auth/sign-in.test.ts), [sign-in-form.test.tsx](components/home/sign-in-form.test.tsx)).
- Added [frontend/README.md](README.md) with folder layout, conventions and Next.js 16 notes, and corrected the root README (it had said the take-home was React).
- **Kebab-case:** all files already complied. The AI added `eslint-plugin-check-file` in [eslint.config.mjs](eslint.config.mjs) so `npm run lint` (and CI) rejects badly named files, and proved it by adding a `BadName.tsx` and `BadFolder/`, watching lint fail, then deleting them.
- Before pushing, listed what was unpushed, warned that a push to `heikal` would auto-merge into `main`, and asked for approval. Then pulled `main`, committed and pushed (`288a4ad`). CI passed and auto-merged it.

**Checks**

- Lint, typecheck, 9 tests and production build passed locally, then again in CI.
- Checked visually on desktop and mobile in **light mode only**; dark mode was not visually checked by the AI.

**Things the AI raised for the team**

- `rules.md` still suggested "React + Vite" (unfilled template); the team should confirm the frontend is Next.js.
- `rules.md` lists "login with real passwords" as out of scope. Our sign-in is a demo mock only, so it fits.
- `@types/node` was bumped to v22 because the test library requires it.

---

### 4. Customer and officer modules on mock data _(in progress)_

**15 Dec 2026, from 10:08**

**Prompt**

> we have multiple module like users, documents submit pages, approvals workflow page, we can start to think to develop it now, by just using the mock data while waiting for the backend teams. all the ui can be follow from what i have done, the structure ui already there. we try to avoid wasting time now

**What exists on disk so far (not committed)**

- **A mock API behind one interface.** [lib/api/types.ts](lib/api/types.ts) defines `Api`; [lib/api/index.ts](lib/api/index.ts) exports `api = mockApi`. Pages import only from `lib/api`, so switching to the real backend means adding an HTTP implementation, with no page changes. Errors use the HTTP codes the backend will return (400, 401, 403, 404, 409) via [api-error.ts](lib/api/api-error.ts).
- **Business rules as plain, tested functions** in `lib/claims/`: the status state machine ([workflow.ts](lib/claims/workflow.ts)), urgency sorting ([urgency.ts](lib/claims/urgency.ts)) and file attachment rules ([documents.ts](lib/claims/documents.ts): PDF/JPEG/PNG/WebP, 10 MB each, 5 files max), each with a `.test.ts` beside it.
- **Customer pages:** my claims, new claim form, claim tracker with timeline and reply card.
- **Officer pages:** urgency-sorted queue, claim detail with take on / request info / approve / reject dialogs, users directory.
- **Shared UI:** app shell with sidebar nav, and new `ui/` building blocks (badge, card, modal, select, tabs, textarea, avatar, empty state).

**To fill in when the session finishes:** test results, what was changed by hand, and the commit hash.

---

### 5. This journal

**15 Dec 2026, 10:18**

**Prompt**

> create master ai journal for the frontend

**What the AI did**

- Read the Claude Code session logs for this project and the git history, and wrote this file from them, so the prompts are real and each result is tied to a commit or a file.

---

## Decisions: who made them

| Decision                                                    | Made by                                            | Why                                                                                           |
| ----------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Next.js + React                                             | Human                                              | Team skill; reuse the take-home look                                                          |
| TypeScript, Tailwind, React Hook Form + Zod, TanStack Query | AI suggested, human accepted                       | Typed status union and API contract; consistent styling; validated forms; cached server state |
| Rebuild the Angular take-home design in React               | AI, after finding it was Angular                   | Copying wasn't possible; the design system was kept                                           |
| Mock sign-in and mock API behind one interface              | AI                                                 | Frontend can be built before the backend; one file to swap later                              |
| Kebab-case file names, enforced by lint                     | Human asked, AI enforced                           | Consistent naming across the team, checked in CI                                              |
| Auto-merge to `main` without PRs                            | Human asked for auto-merge; no-PR was a limitation | Repo setting couldn't be enabled by API                                                       |
| Never push to `main`, no AI co-author in commits            | Human                                              | Team workflow and commit history policy                                                       |
| `Info Requested → In Review` after customer reply           | AI's reading of the brief                          | **Still to confirm with the team**                                                            |

## Where the AI was wrong or limited

- **Assumed the take-home was React** (from our prompt). It was Angular; the AI noticed, said so, and rebuilt instead of importing.
- **Couldn't create PRs from CI**, so auto-merge skips review.
- **Changed a repo permission while experimenting**, then reverted it and told us.
- **Only checked light mode** on the homepage; dark mode needs a human look.
- Its training data predates Next.js 16, so [AGENTS.md](AGENTS.md) tells it to read the installed docs first.

## Open items

- [ ] Confirm the `Info Requested → In Review` transition with the team and QA.
- [ ] Visually check dark mode on every page.
- [ ] Finish entry 4: test results, hand edits, commit hash.
- [ ] Replace the mock API and mock sign-in once the backend is ready.

---

## Entry template

```markdown
### N. <short title>

**<date>, <time>**

**Prompt**

> <exactly as typed>

**What the AI did**

- <files and behaviour, with commit hash if pushed>

**Human decisions**

- <what we accepted, changed or rejected, and why>

**Checks**

- <lint / typecheck / tests / build / manual check, and what was NOT checked>
```
