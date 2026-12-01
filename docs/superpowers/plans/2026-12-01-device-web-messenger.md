# Device web messenger implementation plan
Goal: Restore real internet messaging without a guest-auth provider prerequisite.
Spec: docs/superpowers/specs/2026-12-01-device-web-messenger.md
Architecture: Vite browser UI → authenticated device-token Edge Function → service-only Supabase tables and private storage.
- [x] Add failing security tests, implement token, ID, membership, text and origin validation.
- [x] Add independent dm_* schema and service-only RPC grants; deploy Edge Function with custom authentication.
- [x] Restore online UI and add device-api adapter; no login or guest sign-in.
- [x] Fresh backend review. Add pagination and actor-scoped send lock in response.
- [x] Run three-device live integration test for contacts, direct/group messages, receipts, private photos, outsider denial, blocks and themes; advisors clean.
- [ ] Final build, commit, push and publish exact source state.
- [ ] Verify published browser startup and accountless web interaction.
