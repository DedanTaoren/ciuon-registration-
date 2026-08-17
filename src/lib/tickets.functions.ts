import { createServerFn } from "@tanstack/react-start";

export const getTicket = createServerFn({ method: "GET" })
  .inputValidator((data: { code: string }) => ({ code: String(data.code).slice(0, 40) }))
  .handler(async ({ data }) => {
    // Use anon client (public access) instead of admin to avoid requiring SUPABASE_SERVICE_ROLE_KEY
    // The RLS policy "public view ticket by code" allows public read access to registrations
    const { createClient } = await import("@supabase/supabase-js");
    const supabaseUrl = process.env["VITE_SUPABASE_URL"] || process.env["SUPABASE_URL"];
    const supabaseKey = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || process.env["SUPABASE_PUBLISHABLE_KEY"];
    
    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Missing Supabase configuration");
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const { data: reg } = await supabase
      .from("registrations")
      .select(
        "id, reg_code, title, first_name, last_name, email, category, attendance_mode, created_at, package_id, event_id",
      )
      .eq("reg_code", data.code)
      .maybeSingle();
    if (!reg) return null;
    const { data: event } = await supabase
      .from("events")
      .select("id, title, venue, starts_at, description")
      .eq("id", reg.event_id)
      .maybeSingle();
    let packageName: string | null = null;
    let perks: string[] = [];
    if (reg.package_id) {
      const { data: pkg } = await supabase
        .from("packages")
        .select("name, package_perks(perks(name))")
        .eq("id", reg.package_id)
        .maybeSingle();
      packageName = pkg?.name ?? null;
      perks = ((pkg?.package_perks ?? []) as { perks: { name: string } | null }[])
        .map((pp) => pp.perks?.name)
        .filter(Boolean) as string[];
    }
    return { reg, event, packageName, perks };
  });
