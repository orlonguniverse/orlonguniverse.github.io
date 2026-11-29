import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://orlonguniverse.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

const respond = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond(405, { success: false, message: "Method not allowed." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization");

  if (!supabaseUrl || !anonKey || !serviceKey || !authorization) {
    return respond(500, { success: false, message: "The account deletion service is not fully configured." });
  }

  try {
    const caller = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { autoRefreshToken: false, persistSession: false }
    });
    const { data: authData, error: authError } = await caller.auth.getUser();
    if (authError || !authData.user) return respond(401, { success: false, message: "Please sign in again before deleting an account." });

    const { data: isModerator, error: roleError } = await caller.rpc("is_reader_moderator");
    if (roleError || isModerator !== true) return respond(403, { success: false, message: "Moderator access is required." });

    const body = await req.json().catch(() => ({}));
    const targetUserId = String(body?.target_user_id || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUserId)) {
      return respond(400, { success: false, message: "A valid reader account was not supplied." });
    }
    if (targetUserId === authData.user.id) {
      return respond(400, { success: false, message: "You cannot delete your own moderator account." });
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
    const { data: targetData, error: targetError } = await admin.auth.admin.getUserById(targetUserId);
    if (targetError || !targetData.user) return respond(404, { success: false, message: "The reader account could not be found." });
    const targetEmail = targetData.user.email || "(no email address)";

    const { count: moderatorCount, error: countError } = await admin
      .from("reader_moderators")
      .select("user_id", { count: "exact", head: true });
    if (countError) return respond(500, { success: false, message: "Could not verify moderator safeguards: " + countError.message });
    const { data: targetModerator, error: targetModeratorError } = await admin
      .from("reader_moderators")
      .select("user_id")
      .eq("user_id", targetUserId)
      .maybeSingle();
    if (targetModeratorError) return respond(500, { success: false, message: "Could not verify the selected account's role." });
    if (targetModerator && (moderatorCount || 0) <= 1) {
      return respond(400, { success: false, message: "The final moderator account is protected and cannot be deleted." });
    }

    const { data: audit, error: auditError } = await admin
      .from("reader_account_deletion_log")
      .insert({
        target_user_id: targetUserId,
        target_email: targetEmail,
        deleted_by: authData.user.id,
        deleted_by_email: authData.user.email || null,
        status: "started"
      })
      .select("deletion_id")
      .single();
    if (auditError) return respond(500, { success: false, message: "Could not create the deletion audit record. Run the account deletion SQL setup first." });

    // Reuse the existing moderator factory-reset routine so known Orlong
    // reader-owned records are cleared before the Auth identity is removed.
    const { data: resetData, error: resetError } = await caller.rpc("moderator_reset_reader_account", {
      target_user_id: targetUserId,
      reset_mode: "factory"
    });
    if (resetError) {
      await admin.from("reader_account_deletion_log").update({
        status: "failed",
        error_message: "Factory reset failed: " + resetError.message
      }).eq("deletion_id", audit.deletion_id);
      return respond(500, { success: false, message: "The account was not deleted because its Orlong data could not be safely cleared: " + resetError.message });
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(targetUserId);
    if (deleteError) {
      await admin.from("reader_account_deletion_log").update({
        status: "failed",
        factory_reset_records: resetData?.deleted_records || {},
        error_message: "Factory reset completed, but Auth deletion failed: " + deleteError.message
      }).eq("deletion_id", audit.deletion_id);
      return respond(500, { success: false, message: "The reader's Orlong data was reset, but Supabase could not remove the login: " + deleteError.message + ". The account still exists and can be checked again." });
    }

    await admin.from("reader_account_deletion_log").update({
      status: "completed",
      factory_reset_records: resetData?.deleted_records || {},
      completed_at: new Date().toISOString()
    }).eq("deletion_id", audit.deletion_id);

    return respond(200, {
      success: true,
      message: "Reader account permanently deleted.",
      target_email: targetEmail,
      deletion_id: audit.deletion_id
    });
  } catch (error) {
    console.error("Moderator reader account deletion failed:", error);
    return respond(500, { success: false, message: error instanceof Error ? error.message : "Unexpected account deletion error." });
  }
});
