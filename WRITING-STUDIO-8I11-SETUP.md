# Writing Studio · 8I.11 Final Integration, Security & Polish

## Required database hardening
1. Open the [Supabase SQL Editor](https://supabase.com/dashboard/project/kqfwtzrfqsfampqfzoal/sql/new).
2. Open [stage-8i11-final-integration-security-polish.sql](https://github.com/orlonguniverse/orlonguniverse.github.io/blob/main/supabase/stage-8i11-final-integration-security-polish.sql).
3. Copy the entire SQL file into the editor and click **Run**.
4. Refresh the Writing Studio with **Ctrl + Shift + R**.

This migration does not alter manuscripts, documents, research, references, groups, comments, suggestions or saved versions. It replaces access/discovery RPC definitions so expired or revoked memberships no longer grant access and tightens function execution grants.

## Final integration changes
- Permission lookup failures now fail closed: the interface does not assume Owner access when a role check errors.
- Project selection checks the role before loading project documents.
- Full project ZIP backup is restricted to project Owners and Editors.
- Added consistent keyboard focus visibility and reduced-motion support across the Studio.
- Invitation expiry is applied consistently to project role checks, workspace access, project discovery and collaborator/invitation status.
- User-scoped invitation listing and dismissal RPCs are restricted to authenticated accounts.

## Recommended final acceptance test
Use two accounts if available: the project owner and a test collaborator. Do not use a real collaborator's account for destructive tests.

1. Owner can open, edit, save, export and manage their project.
2. Project Editor can edit permitted project documents and manage allowed research/reference/group features, but cannot change project ownership or create invitations.
3. Reviewer can read and comment/submit suggestions but cannot edit, import, create references/groups or export a full project backup.
4. A document-only collaborator sees only the invited document and does not gain project-wide references or management tools.
5. Revoking a membership or invitation removes access on the next fresh request/session.
6. An expired invitation cannot grant workspace or project access.
7. Sign out and sign back in; the correct project list and permissions return.
8. Save a document, refresh, reopen it, compare a version, and verify the latest text remains intact.
9. Import a small TXT/Markdown/DOCX test file, export a backup, and inspect the resulting files.

## Local AI privacy
The local editorial model runs through Transformers.js in a browser worker. The model runtime and model weights are downloaded from their hosting CDNs when needed; manuscript prompts are passed to the browser worker for local inference, not submitted to an AI API. Normal document saving still uses the Studio's configured Supabase project.

## Scope and limitations
- This is not a formal penetration test or independent security certification.
- Permission enforcement remains in Supabase RLS and security-definer RPCs; client-side controls are usability safeguards.
- No manuscript content is sent to a paid AI service by this stage.
- Test invitation expiry and revocation with dedicated test invitations; do not revoke active real collaborators as part of acceptance testing.
