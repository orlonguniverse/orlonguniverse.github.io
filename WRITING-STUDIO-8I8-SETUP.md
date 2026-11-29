# Writing Studio — Stage 8I.8 setup

Stage 8I.8 adds private project/document invitations, account-based access, shared comments and tracked text suggestions.

## 1. Apply the database migration

The website code is published separately from the Supabase database. Run this SQL migration before using the new collaboration features:

1. Open the Supabase dashboard for the Orlong project.
2. Select **SQL Editor** → **New query**.
3. Open [stage-8i8-collaboration-invitations.sql](https://github.com/orlonguniverse/orlonguniverse.github.io/blob/main/supabase/stage-8i8-collaboration-invitations.sql).
4. Copy the entire SQL file into the new query.
5. Click **Run** and wait for the success result.

This migration is additive. It creates invitation, membership, comment and suggestion tables, then updates Writing Studio Row Level Security policies. It does not delete projects, documents or version history.

## 2. Create an invitation

1. Sign in to the Writing Studio with the moderator/project-owner account.
2. Open a project.
3. Expand **COLLABORATION & PRIVATE INVITATIONS**.
4. Give the invitation a label.
5. Choose **Entire project** or **One document only**.
6. Choose a permission:
   - **Reviewer** — read-only document access, can post comments and submit tracked suggestions.
   - **Editor** — can edit documents and accept or reject tracked suggestions.
7. Set a redemption limit (defaults to one) and, optionally, an expiry date.
8. Select **GENERATE INVITATION CODE**.
9. Copy the code immediately. The full code is only shown once; the invitation list displays metadata and a short prefix, not the secret code.

Send the code privately to the intended person. Do not post it publicly. Anyone who obtains an unused code can redeem it, subject to its use limit and expiry.

## 3. Redeem an invitation

The invited person needs a free Orlong account and must be signed in:

1. If they do not have an account, create one through the site's account sign-in/create-account control and confirm the email address if prompted.
2. Open the [Writing Studio](https://orlonguniverse.github.io/writing-studio/).
3. Sign in.
4. If the account does not already have Studio access, enter the invitation code in **PRIVATE STUDIO ACCESS** and select **REDEEM INVITATION**.

Access is attached to that signed-in account and limited to the invited project or document. The code does not publish the manuscript or bypass account authentication.

## 4. Manage and revoke invitations

The project owner can view the invitation list from the collaboration panel. It shows the invitation label, scope, role, number of redemptions, expiry and active/revoked status.

Select **REVOKE** to disable a code. Revocation also removes the access granted by that invitation from accounts that already redeemed it. If someone has another active invitation to the same project, that separate permission remains.

## 5. Comments, suggestions and editing behaviour

- Collaborators can post document comments.
- Collaborators can submit tracked suggestions with the exact existing text, a proposed replacement and an optional reason.
- Editors and project owners can accept a suggestion (which applies the replacement and creates a version snapshot) or reject it.
- Reviewers cannot edit the manuscript directly or resolve suggestions.
- Editors can edit documents. The project owner retains project settings, invitation management and document deletion controls.
- Concurrent edits are not live Google-Docs-style co-editing. The Studio checks the document's last-updated value before saving, so a collaborator's newer save is not silently overwritten. If a conflict is detected, the unsaved text remains on screen and the editor must copy it and reopen the latest version before merging.

## 6. Privacy and existing access codes

Writing Studio invitations are separate from the site's existing reader/reward access-code campaigns. Those existing codes do not grant manuscript access.

The invitation code is a private bearer credential, so share it only with the intended collaborator. Use a one-person redemption limit for individual invitations, set an expiry when appropriate, and revoke it when access should end.
