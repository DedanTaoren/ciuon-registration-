import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { StaffShell } from "@/components/app/StaffShell";
import { AdminGuard } from "@/components/AdminGuard";

export const Route = createFileRoute("/_authenticated/admin/messages")({
  head: () => ({
    meta: [
      { title: "Inquiries — CI UoN Events" },
      { name: "description", content: "Read and manage contact form inquiries from visitors." },
      { property: "og:title", content: "Inquiries — CI UoN Events" },
      { property: "og:description", content: "Visitor inquiries inbox." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MessagesPage,
});

function MessagesPage() {
  return (
    <AdminGuard requiredPath="/admin/messages">
      <Messages />
    </AdminGuard>
  );
}

function Messages() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["messages"],
    queryFn: async () =>
      (await supabase.from("contact_messages").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  async function setStatus(id: string, status: string) {
    const { error } = await supabase.from("contact_messages").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["messages"] });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("contact_messages").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["messages"] });
  }

  return (
    <StaffShell title="Inquiries">
      <div className="space-y-3">
        {data?.map((m) => (
          <div key={m.id} className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{m.subject || "(No subject)"}</p>
                <p className="text-xs text-muted-foreground">
                  {m.name} · {m.email} · {new Date(m.created_at).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <select
                  value={m.status}
                  onChange={(e) => setStatus(m.id, e.target.value)}
                  className="h-8 rounded-md border border-input bg-background px-2"
                >
                  <option value="new">New</option>
                  <option value="in_progress">In progress</option>
                  <option value="resolved">Resolved</option>
                </select>
                <a className="underline" href={`mailto:${m.email}`}>
                  Reply
                </a>
                <button className="text-destructive" onClick={() => remove(m.id)}>
                  Delete
                </button>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm">{m.message}</p>
          </div>
        ))}
        {!data?.length && <p className="text-sm text-muted-foreground">No inquiries yet.</p>}
      </div>
    </StaffShell>
  );
}
