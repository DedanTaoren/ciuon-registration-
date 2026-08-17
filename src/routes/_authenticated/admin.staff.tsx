import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { StaffShell } from "@/components/app/StaffShell";
import { useRoles, type AppRole } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/admin/staff")({
  head: () => ({
    meta: [
      { title: "Staff & roles — CI UoN Events" },
      { name: "description", content: "Manage staff accounts and role-based access for the events system." },
      { property: "og:title", content: "Staff & roles — CI UoN Events" },
      { property: "og:description", content: "Super Admin, Event Manager and Check-in Staff roles." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StaffAdmin,
});

const ROLES: AppRole[] = ["super_admin", "event_manager", "checkin_staff"];
const LABEL: Record<AppRole, string> = {
  super_admin: "Super Admin",
  event_manager: "Event Manager",
  checkin_staff: "Check-in Staff",
};

function StaffAdmin() {
  const qc = useQueryClient();
  const { isSuperAdmin } = useRoles();

  const { data } = useQuery({
    queryKey: ["staff"],
    queryFn: async () => {
      const profiles = (await supabase.from("profiles").select("*").order("created_at")).data ?? [];
      const roles = (await supabase.from("user_roles").select("user_id, role")).data ?? [];
      return { profiles, roles };
    },
  });

  async function toggleRole(userId: string, role: AppRole, has: boolean) {
    const { error } = has
      ? await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role)
      : await supabase.from("user_roles").insert({ user_id: userId, role });
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["staff"] });
  }

  return (
    <StaffShell title="Staff & roles">
      {!isSuperAdmin && (
        <p className="mb-4 rounded-md bg-secondary px-4 py-3 text-sm text-muted-foreground">
          Only a Super Admin can change roles.
        </p>
      )}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Person</th>
              {ROLES.map((r) => (
                <th key={r} className="px-4 py-3">
                  {LABEL[r]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.profiles.map((p) => (
              <tr key={p.id} className="border-t border-border">
                <td className="px-4 py-3">
                  <div className="font-medium">{p.full_name || "—"}</div>
                  <div className="text-xs text-muted-foreground">{p.email}</div>
                </td>
                {ROLES.map((r) => {
                  const has = (data.roles ?? []).some((x) => x.user_id === p.id && x.role === r);
                  return (
                    <td key={r} className="px-4 py-3">
                      <button
                        disabled={!isSuperAdmin}
                        onClick={() => toggleRole(p.id, r, has)}
                        className={`rounded-full px-3 py-1 text-xs font-medium disabled:opacity-50 ${
                          has ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                        }`}
                      >
                        {has ? "Granted" : "Grant"}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        New staff create an account on the sign-in page; the first account registered becomes Super Admin automatically.
      </p>
    </StaffShell>
  );
}
