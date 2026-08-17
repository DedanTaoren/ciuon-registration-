import { useEffect, useState, ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

interface AdminGuardProps {
  children: ReactNode;
  requiredPath: string;
}

export function AdminGuard({ children, requiredPath }: AdminGuardProps) {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkAdminAccess() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          navigate({ to: "/auth" });
          return;
        }

        // Check if user has super_admin role
        const { data: roles } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "super_admin");

        if (roles && roles.length > 0) {
          setIsAdmin(true);
        } else {
          setIsAdmin(false);
          navigate({ to: "/" });
        }
      } catch (error) {
        console.error("Error checking admin access:", error);
        setIsAdmin(false);
        navigate({ to: "/" });
      }
    }

    checkAdminAccess();
  }, [navigate]);

  if (isAdmin === null) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  if (!isAdmin) {
    return null;
  }

  return <>{children}</>;
}
