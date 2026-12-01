# Hesap zorunluluğunu kaldırma
User request: “kaldır şu misafir hesabı filan ya”. Prior anonymous authentication blocked all application rendering because provider was disabled and user could not complete dashboard login.
Implementation choice announced: remove remote auth from the current browser entrypoint; open a useful local notes workspace immediately. This does not claim to provide accountless worldwide messaging. Banner and settings explain local-only storage, no delivery/read claims, no remote contacts or groups. Preserve existing Supabase data and ACLs.
Alternative of weakening remote RLS or exposing chats publicly is rejected. A future internet messaging release needs a separate identity design.
Verify: local persistence tests for no-account startup, notes/theme restore and rejection of invalid writes; standard suite/build; production browser checks of notes/theme reload and absence of the prior auth error.
