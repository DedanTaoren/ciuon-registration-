import { supabase } from "@/integrations/supabase/client";

export async function adminLogout() {
  await supabase.auth.signOut();
}
