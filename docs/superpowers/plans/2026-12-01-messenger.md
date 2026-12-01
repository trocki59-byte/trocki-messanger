# trocki-messanger Implementation Plan
> Execute inline using superpowers:executing-plans.
**Goal:** Build and publish the approved independent guest messenger.
**Architecture:** Static browser client; Supabase Auth, Postgres and private Storage enforce identity and conversation membership. Realtime plus periodic refresh recover missed events.
**Tech Stack:** JavaScript modules, Supabase JS, Vite, Node test runner, Sites.
**Spec:** docs/superpowers/specs/2026-12-01-messenger-design.md
## Global Constraints
- Name trocki-messanger; no VITANEX branding or password screens.
- Default Gece theme with Sade/Mor/Sıcak settings.
- Preserve existing Supabase data and protect all chat/media access.
## Review Focus
- Outsider cannot read messages or attachments.
- Blocked direct sender cannot bypass UI restrictions.
- Invalid uploads and empty/overlong text are rejected.
- Network errors preserve unsent input and never pretend success.
- Anonymous identity survives reload; clearing data is explained.
## Task 1: Domain and database
Files: src/domain.js, tests/domain.test.js, supabase/migrations/*.
- [ ] Write failing Node tests for text, attachment validation, escaped HTML and receipt semantics; run node --test.
- [ ] Implement functions and run passing tests.
- [ ] Add additive migration, verify policies through catalog and authenticated multi-user integration checks.
## Task 2: Client
Files: index.html, src/main.js, src/style.css, src/api.js, public/*.
- [ ] Implement automatic guest session, profile, themes, contacts, blocks, conversations, group creation, uploads, recording, receipts and notification permission.
- [ ] Build with npm run build; verify anonymous-session and multi-user API flows.
## Task 3: Publish
Files: README.md, .openai/hosting.json.
- [ ] Review permissions and rendering, run tests/build, commit and push source.
- [ ] Package static output and deploy the exact source commit through Sites.
- [ ] Verify terminal deployment result and report URL and limitations.
