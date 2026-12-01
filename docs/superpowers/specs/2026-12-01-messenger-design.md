# trocki-messanger
Independent responsive web messenger, unrelated to VITANEX. User authorized implementation and publishing on 2026-12-01.
Guest authentication only, automatic unique number, editable display name; no username/password forms. Supabase anonymous sessions persist on the current browser; clearing browser data loses the guest identity.
Scope: private direct/group text chat, image and recorded voice messages, contacts, direct-message blocking, presence, server delivery and per-recipient read receipts, browser notifications while the app is running. Closed-app push and end-to-end encryption are not part of this release.
Selected design: dark navy/mint Gece, switchable Sade/Mor/Sıcak, stored per account. Turkish copy, accessible mobile conversation navigation, real empty states and explicit errors.
Approaches considered: own application server vs managed Supabase. Use existing Supabase project ytgsmsvrkglszvitefdn without replacing existing tables; extend profiles and add namespaced chat tables with membership RLS and private storage. Static browser application using Supabase JS, Vite build, Sites publication. Existing GitHub source repository retained.
