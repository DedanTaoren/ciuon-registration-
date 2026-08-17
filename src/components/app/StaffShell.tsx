import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const links = [
  { to: "/admin", label: "Dashboard" },
  { to: "/admin/events", label: "Events" },
  { to: "/admin/attendees", label: "Attendees" },
  { to: "/admin/messages", label: "Inquiries" },
  { to: "/admin/staff", label: "Staff" },
  { to: "/scan", label: "Scanner" },
] as const;

export function StaffShell({ children, title }: { children: React.ReactNode; title: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function signOut() {
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut();
      navigate({ to: "/auth", replace: true });
    } catch (error) {
      toast.error("Logout failed");
    }
  }

  return (
    <div className="min-h-screen bg-secondary/40">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          <Link to="/" className="font-serif text-base font-semibold text-primary">
            CI UoN Events
          </Link>
          <nav className="flex flex-1 flex-wrap gap-1 text-sm">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                activeOptions={{ exact: l.to === "/admin" }}
                activeProps={{ className: "bg-primary text-primary-foreground" }}
                className="rounded-md px-3 py-1.5 font-medium hover:bg-accent"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <button onClick={signOut} className="flex items-center gap-1 rounded-md px-3 py-1.5 text-sm hover:bg-accent">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
