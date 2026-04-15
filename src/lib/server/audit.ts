import { getSupabaseAdminClient } from "@/lib/server/supabase";

type AuditEvent = {
  actorName: string;
  actorRole: string;
  ministryId?: string;
  action: string;
  details?: Record<string, unknown>;
};

export async function logAuditEvent(event: AuditEvent): Promise<void> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return;

  try {
    const { error } = await supabase.from("audit_logs").insert({
      actor_name: event.actorName,
      actor_role: event.actorRole,
      ministry_id: event.ministryId ?? null,
      action: event.action,
      details: event.details ?? {},
    });

    if (error) {
      console.error("audit_logs insert failed:", error.message);
    }
  } catch (error) {
    console.error("audit_logs insert exception:", error);
  }
}
