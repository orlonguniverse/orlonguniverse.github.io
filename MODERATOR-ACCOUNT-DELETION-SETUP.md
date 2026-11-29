# Orlong — Permanent Reader Account Deletion Setup

This adds a permanent **DELETE ACCOUNT** action to Moderator HQ. It is separate from Collection Reset and Factory Reset.

## What it does

- Requires an authenticated Orlong moderator.
- Prevents a moderator from deleting their own account.
- Protects the final remaining moderator account.
- Requires the moderator to type the reader's exact email address and confirm a second time in Moderator HQ.
- Reuses the existing secure Factory Reset RPC to clear known Orlong reader-owned records and revoke access grants.
- Permanently deletes the selected Supabase Auth user.
- Keeps a private deletion audit record with the target email, moderator, completion state and reset counts. The audit does not have a foreign key to the deleted user, so it survives account deletion.

If the Factory Reset fails, the Auth user is not deleted. If Supabase Auth refuses deletion after the reset, the account remains but its Orlong data has been factory-reset; the audit records the failure.

## Step 1 — Run the SQL migration

1. Open the [Orlong Supabase SQL Editor](https://supabase.com/dashboard/project/kqfwtzrfqsfampqfzoal/sql/new).
2. Open `supabase/stage-9b-moderator-delete-reader.sql` in this GitHub repository.
3. Copy the entire file.
4. Paste it into a new Supabase SQL query.
5. Click **Run**.
6. Confirm that the query succeeds.

## Step 2 — Deploy the Edge Function

The function is in `supabase/functions/moderator-delete-reader/index.ts`.

Open your terminal / PowerShell in the local folder for the Orlong website repository. Run:

```powershell
supabase login
supabase link --project-ref kqfwtzrfqsfampqfzoal
supabase functions deploy moderator-delete-reader
```

The Supabase Edge Function receives its project URL and service-role key from the Supabase runtime environment. Do not put the service-role key in website JavaScript, GitHub, or this file.

## Step 3 — Use Moderator HQ

1. Open [Moderator HQ](https://orlonguniverse.github.io/moderator/).
2. Open **READER ACCOUNT MANAGEMENT**.
3. Search by the reader's email address or display name.
4. Select **DELETE ACCOUNT** beside the correct reader.
5. Type the exact email address, then confirm the second prompt.

The current moderator account cannot delete itself. The final moderator account is protected.

## Important

This is permanent. The reader will lose their ability to sign in, and their known Orlong account data and permissions are removed. The deletion audit is retained for administration. This setup does not delete unrelated email-provider records or any external copies the reader may have made.

No Resend SMTP settings are involved in account deletion.
