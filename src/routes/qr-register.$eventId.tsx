import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/app/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useState } from "react";
import { createDirectRegistration } from "@/lib/registration";

interface QRRegisterSearch {
  source?: string;
}

export const Route = createFileRoute("/qr-register/$eventId")({
  head: () => ({
    meta: [
      { title: "Event Registration" },
      { name: "description", content: "Register for the event using the QR code." },
    ],
  }),
  component: QRRegistrationPage,
  validateSearch: (search: Record<string, any>): QRRegisterSearch => ({
    source: search.source as string | undefined,
  }),
});

function QRRegistrationPage() {
  const { eventId } = Route.useParams();
  const search = Route.useSearch() as QRRegisterSearch;
  
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    institution: "",
    specialization: "",
    category: "student",
    package_id: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const { data: event } = useQuery({
    queryKey: ["event", eventId],
    queryFn: async () =>
      (await supabase.from("events").select("*").eq("id", eventId).single()).data,
  });

  const { data: packages } = useQuery({
    queryKey: ["packages", eventId],
    queryFn: async () =>
      (await supabase.from("packages").select("*").eq("event_id", eventId)).data ?? [],
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.first_name || !formData.last_name || !formData.email) {
      toast.error("Please fill in required fields");
      return;
    }

    setSubmitting(true);
    try {
      const reg_code = `QR-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      const data = await createDirectRegistration({
        event_id: eventId,
        reg_code,
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone: formData.phone,
        institution: formData.institution,
        specialization: formData.specialization,
        category: formData.category,
        attendance_mode: "onsite",
        package_id: formData.package_id || null,
        autoCheckIn: true,
      });

      toast.success("Registration successful!");
      setFormData({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        institution: "",
        specialization: "",
        category: "student",
        package_id: "",
      });

      setTimeout(() => {
        alert(`Welcome! Your registration code is: ${data.reg_code}\n\nPlease save this for check-in.`);
      }, 500);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Registration failed. Please try again.";
      console.error(error);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <main className="mx-auto max-w-md px-4 py-16 text-center">
          <p>Loading event details...</p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-8">
        <div className="rounded-xl border border-border bg-card p-6">
          <h1 className="text-2xl font-semibold">Register for Event</h1>
          {search?.source === "qr" && (
            <div className="mt-2 flex items-center gap-2 rounded-lg bg-blue-50 p-2 text-sm text-blue-900">
              ✓ You scanned the QR code successfully
            </div>
          )}

          {event.cover_image_url && (
            <img
              src={event.cover_image_url}
              alt={event.title}
              className="mt-4 h-40 w-full rounded-lg object-cover"
            />
          )}

          <p className="mt-4 font-semibold text-lg">{event.title}</p>
          <p className="text-sm text-muted-foreground">
            {new Date(event.starts_at).toLocaleDateString()} · {event.venue}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="fname">First Name *</Label>
                <Input
                  id="fname"
                  required
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="lname">Last Name *</Label>
                <Input
                  id="lname"
                  required
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="inst">Institution</Label>
              <Input
                id="inst"
                value={formData.institution}
                onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="spec">Specialization</Label>
              <Input
                id="spec"
                value={formData.specialization}
                onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="cat">Category</Label>
              <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                <SelectTrigger id="cat">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Student</SelectItem>
                  <SelectItem value="staff">Staff</SelectItem>
                  <SelectItem value="guest">Guest</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {packages.length > 0 && (
              <div>
                <Label htmlFor="pkg">Package</Label>
                <Select value={formData.package_id} onValueChange={(v) => setFormData({ ...formData, package_id: v })}>
                  <SelectTrigger id="pkg">
                    <SelectValue placeholder="Select a package" />
                  </SelectTrigger>
                  <SelectContent>
                    {packages.map((pkg) => (
                      <SelectItem key={pkg.id} value={pkg.id}>
                        {pkg.name} {pkg.price ? `- KES ${pkg.price}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Registering..." : "Complete Registration"}
            </Button>
          </form>

          <p className="mt-4 text-xs text-muted-foreground text-center">
            By registering, you agree to receive event updates via email.
          </p>
        </div>
      </main>
    </div>
  );
}
