# Project brief

## Problem
[One sentence. e.g. "Claims staff spend hours sorting claim emails and writing replies by hand."]

## Users
- [User 1, e.g. Client – submits a claim and wants a fast reply]
- [User 2, e.g. Claims officer / team lead – reviews and approves]

## Workflow (the core flow – build this first)
1. Trigger: [e.g. a new claim arrives (email text or form)]
2. AI agent: [e.g. classify the claim type and urgency, draft a reply]
3. Human approval: [e.g. team lead approves, edits or rejects the draft]
4. Output: [e.g. reply is sent/saved, and every action is logged]

## Definition of done
- [ ] A user can [submit a claim] in the UI
- [ ] The AI [classifies + drafts] and the result shows in the UI
- [ ] A team lead can [approve / reject]
- [ ] Every step is saved in the database and visible in a log
- [ ] At least [3] automated tests pass
- [ ] README explains how to run it and how AI was used

## Out of scope (do NOT build today)
- Login with real passwords, payments, email sending to real addresses, fancy styling

## Tech stack
- Backend: [.NET 8 Web API + EF Core + SQLite]  OR  [Node.js + TypeScript + Fastify]
- Frontend: [React + Vite]
- Database: [SQLite – no setup needed]
- AI: [which LLM/API, or a mocked classifier if no API key is provided]

## Rules for the AI agent
- Work in small steps. After each step, tell me what changed and how to test it.
- Keep the code simple and readable. No extra features or abstractions I didn't ask for.
- Never overwrite working code without telling me first.
- Never put API keys or secrets in code – use environment variables / appsettings.Development.json, and add them to .gitignore.
- Validate all input. Return clear error messages (400 for bad input, 404 for not found).
- Write a test for each important rule (classification, approval, status change).
- Explain any decision I might be asked about by the judges.
