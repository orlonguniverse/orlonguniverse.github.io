# Writing Studio — 8I.8A Collaboration Management setup

Stage 8I.8A adds a project collaboration hub, individual membership controls, a private activity feed and unread activity tracking.

## 1. Apply the database migration

The website code and Supabase database are deployed separately. Apply this migration after the earlier 8I.8 and 8I.8A access-refresh migrations:

1. Open the [Orlong Supabase SQL Editor](https://supabase.com/dashboard/project/kqfwtzrfqsfampqfzoal/sql/new).
2. Open [stage-8i8a-collaboration-management.sql](https://github.com/orlonguniverse/orlonguniverse.github.io/blob/main/supabase/stage-8i8a-collaboration-management.sql).
3. Copy the entire SQL file into a new SQL Editor query.
4. Select **Run** and wait for the success result.

This is an additive migration. It does not delete projects, documents, versions, invitation codes or membership records.

## 2. Use the Collaboration Hub

Open a project and expand **COLLABORATION**.

- **Project Activity** shows recent comments, tracked suggestions, invitation creation/revocation and collaborator permission changes.
- **Unread activity** counts events since you last marked the project activity as read. Use **MARK AS READ** to reset the count for your account.
- **Collaborators & Permissions** is available to the project owner. It lists each redeemed access grant, its scope and current status.
- Change an individual grant between **Editor** and **Reviewer** with the role selector and **SAVE ROLE**.
- Use **REVOKE ACCESS** to disable that specific person's access grant. Other active invitations they hold are not changed.
- **Private Invitations** remains the place to create and revoke invitation codes.

Project-level collaborators can see the project activity feed. Only the project owner (and authorised moderator) can see the collaborator roster, change roles, revoke individual memberships or manage invitation codes. A document-only collaborator continues to see only the document they were invited to; they do not receive project-wide dashboard access.

## 3. Activity and privacy

The activity feed records event types and basic context, not manuscript passages, comment bodies, suggested replacement text or invitation secrets. The feed uses generic collaborator labels rather than exposing account email addresses.

Activity begins recording after this migration is installed. Older comments, suggestions and invitations are not backfilled into the feed.

## 4. Important permission behaviour

- Changing a membership role affects only that individual membership.
- Revoking one membership does not revoke other independent invitations held by the same account.
- Revoking an invitation code still removes access granted by that code from all accounts that redeemed it.
- A project remains private. The migration does not grant collaborators project ownership, project creation rights or access to unrelated projects.
