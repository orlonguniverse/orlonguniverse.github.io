# Access-code cleanup and individual permission revocation

This update adds safe access-code removal and per-reader permission revocation to Moderator HQ.

## What changes

- Unused access-code campaigns can be permanently deleted.
- A campaign with redemption history is archived instead of hard-deleted. Archiving disables the code and hides it from the normal list while preserving redemption history and current reader grants.
- Archived campaigns can be shown with **SHOW ARCHIVED** and restored to the list. Restoring does not reactivate the code.
- Each redeemed reader is shown by email. Each permission granted by that campaign has its own **REVOKE ACCESS** control.
- A revocation is recorded against the exact campaign, reader and permission. Redeeming that same campaign again cannot restore that revoked permission.
- If the same permission was granted by a different campaign, that independent grant remains. Revoke that other campaign's grant separately if you also want it removed.
- Reader accounts, unrelated permissions, and other readers' access are not deleted.

## Install the database update

1. Open the [Orlong Supabase SQL Editor](https://supabase.com/dashboard/project/kqfwtzrfqsfampqfzoal/sql/new).
2. Open the SQL file [stage-8c6-access-code-revocation-and-archive.sql](https://github.com/orlonguniverse/orlonguniverse.github.io/blob/main/supabase/stage-8c6-access-code-revocation-and-archive.sql).
3. Copy the entire SQL file.
4. Paste it into a new Supabase SQL Editor query and click **Run**.
5. Wait for the successful completion message. The final verification queries should return the new revocation table and archive column.

This is an additive migration. It does not reset or rewrite existing campaigns, redemptions or grants.

## Use it

1. Open [Moderator Headquarters](https://orlonguniverse.github.io/moderator/).
2. Sign in with a moderator account and open **ACCESS CODE MANAGER**.
3. Use **DELETE** for a code that has never been redeemed.
4. Use **ARCHIVE** for a code with redemption history. Tick **SHOW ARCHIVED** to view archived campaigns later.
5. Expand **REDEMPTION HISTORY** under a campaign. Find the reader and choose **REVOKE ACCESS** beside the exact permission you want to remove.

The access-code manager only displays the first three characters of a code; full codes remain hashed and are never revealed again.
