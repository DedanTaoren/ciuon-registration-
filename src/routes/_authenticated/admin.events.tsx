import { useState, useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Image as ImageIcon, QrCode, Edit2, X, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { StaffShell } from "@/components/app/StaffShell";
import { AdminGuard } from "@/components/AdminGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { QRGeneratorDialog } from "@/components/admin/QRGeneratorDialog";
import { LocationManager, type LocationData } from "@/components/LocationManager";

export const Route = createFileRoute("/_authenticated/admin/events")({
  head: () => ({
    meta: [
      { title: "Manage events — CI UoN Events" },
      { name: "description", content: "Create and manage events, ticket packages and on-site perks." },
      { property: "og:title", content: "Manage events — CI UoN Events" },
      { property: "og:description", content: "Events, packages and perks management." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EventsAdminPage,
});

function EventsAdminPage() {
  return (
    <AdminGuard requiredPath="/admin/events">
      <EventsAdmin />
    </AdminGuard>
  );
}

function EventsAdmin() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [qrEventId, setQrEventId] = useState<string | null>(null);
  const [qrEventTitle, setQrEventTitle] = useState("");
  const [showLocationForm, setShowLocationForm] = useState(false);
  const [autoSaving, setAutoSaving] = useState(false);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [draft, setDraft] = useState({
    title: "",
    description: "",
    venue: "",
    starts_at: "",
    ends_at: "",
    cover_image_url: "",
    street_address: "",
    city: "Nairobi",
    postal_code: "00100",
    country: "Kenya",
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined,
    google_maps_url: "",
    attendance_mode: "onsite" as "onsite" | "online" | "hybrid",
    meeting_link: "",
    meeting_platform: "zoom" as "zoom" | "teams" | "google-meet" | "other",
  });
  const [uploading, setUploading] = useState(false);

  const { data: events } = useQuery({
    queryKey: ["admin-events-full"],
    queryFn: async () =>
      (await supabase.from("events").select("*").order("starts_at", { ascending: false })).data ?? [],
  });

  const { data: detail } = useQuery({
    queryKey: ["event-detail", selected],
    enabled: !!selected,
    queryFn: async () => {
      const perks = (await supabase.from("perks").select("*").eq("event_id", selected!).order("sort_order")).data ?? [];
      const packages =
        (await supabase
          .from("packages")
          .select("*, package_perks(perk_id)")
          .eq("event_id", selected!)
          .order("sort_order")).data ?? [];
      return { perks, packages };
    },
  });

  async function createEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.title || !draft.starts_at) { toast.error("Title and start date are required."); return; }

    const isOnlineEvent = draft.attendance_mode === "online" || draft.attendance_mode === "hybrid";

    // Validate online/hybrid event has meeting link
    if (isOnlineEvent && !draft.meeting_link.trim()) {
      toast.error("Meeting link is required for online and hybrid events.");
      return;
    }

    // Older DBs may not yet have the online-event columns. For in-person events,
    // we skip those fields entirely; for online/hybrid events, we require the migration.
    const insertPayload: Record<string, any> = {
      title: draft.title,
      description: draft.description,
      venue: draft.venue,
      street_address: draft.street_address,
      city: draft.city,
      postal_code: draft.postal_code,
      country: draft.country,
      latitude: draft.latitude,
      longitude: draft.longitude,
      google_maps_url: draft.google_maps_url,
      starts_at: new Date(draft.starts_at).toISOString(),
      ends_at: draft.ends_at ? new Date(draft.ends_at).toISOString() : null,
      cover_image_url: draft.cover_image_url || null,
    };

    if (isOnlineEvent) {
      insertPayload.is_online = true;
      insertPayload.meeting_link = draft.meeting_link;
      insertPayload.meeting_platform = draft.meeting_platform;
    }

    const { error } = await supabase.from("events").insert(insertPayload);
    if (error) {
      if (isOnlineEvent && /is_online|meeting_link|meeting_platform/i.test(error.message)) {
        toast.error("Online event columns are missing in your database. Run the migration for online events first.");
      } else {
        toast.error(error.message);
      }
      return;
    }
    toast.success("Event created");
    setDraft({
      title: "",
      description: "",
      venue: "",
      starts_at: "",
      ends_at: "",
      cover_image_url: "",
      street_address: "",
      city: "Nairobi",
      postal_code: "00100",
      country: "Kenya",
      latitude: undefined,
      longitude: undefined,
      google_maps_url: "",
      attendance_mode: "onsite",
      meeting_link: "",
      meeting_platform: "zoom",
    });
    setShowLocationForm(false);
    qc.invalidateQueries({ queryKey: ["admin-events-full"] });
  }

  async function updateEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEventId) return;
    if (!draft.title || !draft.starts_at) { toast.error("Title and start date are required."); return; }

    const isOnlineEvent = draft.attendance_mode === "online" || draft.attendance_mode === "hybrid";

    if (isOnlineEvent && !draft.meeting_link.trim()) {
      toast.error("Meeting link is required for online and hybrid events.");
      return;
    }

    const updatePayload: Record<string, any> = {
      title: draft.title,
      description: draft.description,
      venue: draft.venue,
      street_address: draft.street_address,
      city: draft.city,
      postal_code: draft.postal_code,
      country: draft.country,
      latitude: draft.latitude,
      longitude: draft.longitude,
      google_maps_url: draft.google_maps_url,
      starts_at: new Date(draft.starts_at).toISOString(),
      ends_at: draft.ends_at ? new Date(draft.ends_at).toISOString() : null,
      cover_image_url: draft.cover_image_url || null,
    };

    if (isOnlineEvent) {
      updatePayload.is_online = true;
      updatePayload.meeting_link = draft.meeting_link;
      updatePayload.meeting_platform = draft.meeting_platform;
    }

    const { error } = await supabase.from("events").update(updatePayload).eq("id", editingEventId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Event updated");
    setEditingEventId(null);
    setDraft({
      title: "",
      description: "",
      venue: "",
      starts_at: "",
      ends_at: "",
      cover_image_url: "",
      street_address: "",
      city: "Nairobi",
      postal_code: "00100",
      country: "Kenya",
      latitude: undefined,
      longitude: undefined,
      google_maps_url: "",
      attendance_mode: "onsite",
      meeting_link: "",
      meeting_platform: "zoom",
    });
    setShowLocationForm(false);
    qc.invalidateQueries({ queryKey: ["admin-events-full"] });
  }

  function startEdit(event: any) {
    setEditingEventId(event.id);
    setDraft({
      title: event.title || "",
      description: event.description || "",
      venue: event.venue || "",
      starts_at: event.starts_at ? new Date(event.starts_at).toISOString().slice(0, 16) : "",
      ends_at: event.ends_at ? new Date(event.ends_at).toISOString().slice(0, 16) : "",
      cover_image_url: event.cover_image_url || "",
      street_address: event.street_address || "",
      city: event.city || "Nairobi",
      postal_code: event.postal_code || "00100",
      country: event.country || "Kenya",
      latitude: event.latitude,
      longitude: event.longitude,
      google_maps_url: event.google_maps_url || "",
      attendance_mode: event.is_online ? (event.meeting_link ? "online" : "online") : "onsite",
      meeting_link: event.meeting_link || "",
      meeting_platform: event.meeting_platform || "zoom",
    });
  }

  function cancelEdit() {
    setEditingEventId(null);
    setDraft({
      title: "",
      description: "",
      venue: "",
      starts_at: "",
      ends_at: "",
      cover_image_url: "",
      street_address: "",
      city: "Nairobi",
      postal_code: "00100",
      country: "Kenya",
      latitude: undefined,
      longitude: undefined,
      google_maps_url: "",
      attendance_mode: "onsite",
      meeting_link: "",
      meeting_platform: "zoom",
    });
    setShowLocationForm(false);
  }

  // Autosave effect for editing
  useEffect(() => {
    if (!editingEventId) return;

    // Clear existing timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    // Set new timeout for autosave
    setAutoSaving(true);
    autoSaveTimeoutRef.current = setTimeout(() => {
      performAutoSave();
    }, 2000); // Autosave after 2 seconds of inactivity

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [draft, editingEventId]);

  async function performAutoSave() {
    if (!editingEventId) return;

    const isOnlineEvent = draft.attendance_mode === "online" || draft.attendance_mode === "hybrid";

    // Skip autosave if meeting link is missing for online events
    if (isOnlineEvent && !draft.meeting_link.trim()) {
      setAutoSaving(false);
      return;
    }

    const updatePayload: Record<string, any> = {
      title: draft.title,
      description: draft.description,
      venue: draft.venue,
      street_address: draft.street_address,
      city: draft.city,
      postal_code: draft.postal_code,
      country: draft.country,
      latitude: draft.latitude,
      longitude: draft.longitude,
      google_maps_url: draft.google_maps_url,
      starts_at: draft.starts_at ? new Date(draft.starts_at).toISOString() : null,
      ends_at: draft.ends_at ? new Date(draft.ends_at).toISOString() : null,
      cover_image_url: draft.cover_image_url || null,
    };

    if (isOnlineEvent) {
      updatePayload.is_online = true;
      updatePayload.meeting_link = draft.meeting_link;
      updatePayload.meeting_platform = draft.meeting_platform;
    }

    const { error } = await supabase.from("events").update(updatePayload).eq("id", editingEventId);
    if (error) {
      console.error("Autosave error:", error);
    } else {
      qc.invalidateQueries({ queryKey: ["admin-events-full"] });
    }
    setAutoSaving(false);
  }

  async function publishEvent() {
    if (!editingEventId) return;
    const { error } = await supabase.from("events").update({ is_published: true }).eq("id", editingEventId);
    if (error) {
      toast.error("Failed to publish event");
      return;
    }
    toast.success("Event published!");
    qc.invalidateQueries({ queryKey: ["admin-events-full"] });
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>, eventId?: string) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB");
      return;
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file");
      return;
    }
    
    setUploading(true);
    try {
      const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
      const { error: uploadError } = await supabase.storage
        .from("event-images")
        .upload(filename, file, { cacheControl: "3600" });
      
      if (uploadError) {
        console.error("Upload error:", uploadError);
        toast.error(`Upload failed: ${uploadError.message || "Unknown error"}`);
        setUploading(false);
        return;
      }

      const { data } = supabase.storage.from("event-images").getPublicUrl(filename);
      const imageUrl = data.publicUrl;

      if (eventId) {
        // Update existing event
        const { error: updateError } = await supabase.from("events").update({ cover_image_url: imageUrl }).eq("id", eventId);
        if (updateError) {
          toast.error("Failed to update event with image");
          setUploading(false);
          return;
        }
        qc.invalidateQueries({ queryKey: ["admin-events-full"] });
      } else {
        // Set for new event
        setDraft({ ...draft, cover_image_url: imageUrl });
      }
      
      toast.success("Image uploaded successfully");
    } catch (error) {
      console.error("Unexpected upload error:", error);
      toast.error(error instanceof Error ? error.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function togglePublish(id: string, value: boolean) {
    await supabase.from("events").update({ is_published: value }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-events-full"] });
  }

  async function removeEvent(id: string) {
    if (!confirm("Delete this event and all its registrations?")) return;
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    setSelected(null);
    qc.invalidateQueries({ queryKey: ["admin-events-full"] });
  }

  async function addPerk(name: string) {
    if (!name.trim() || !selected) return;
    await supabase.from("perks").insert({ event_id: selected, name: name.trim() });
    qc.invalidateQueries({ queryKey: ["event-detail", selected] });
  }

  async function addPackage(form: { name: string; description: string; price: string; perkIds: string[] }) {
    if (!form.name.trim() || !selected) return;
    const { data, error } = await supabase
      .from("packages")
      .insert({
        event_id: selected,
        name: form.name.trim(),
        description: form.description,
        price: Number(form.price) || 0,
      })
      .select("id")
      .single();
    if (error || !data) { toast.error(error?.message ?? "Could not create package"); return; }
    if (form.perkIds.length) {
      await supabase.from("package_perks").insert(form.perkIds.map((perk_id) => ({ package_id: data.id, perk_id })));
    }
    toast.success("Package added");
    qc.invalidateQueries({ queryKey: ["event-detail", selected] });
  }

  const handleLocationChange = (location: LocationData) => {
    setDraft({
      ...draft,
      street_address: location.street_address,
      city: location.city,
      postal_code: location.postal_code,
      country: location.country,
      latitude: location.latitude,
      longitude: location.longitude,
      google_maps_url: location.google_maps_url,
    });
  };

  return (
    <StaffShell title="Events">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <form onSubmit={editingEventId ? updateEvent : createEvent} className="h-fit rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">{editingEventId ? "Edit event" : "Create event"}</h2>
            {editingEventId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="mt-4 grid gap-3">
            <div>
              <Label htmlFor="t">Title</Label>
              <Input id="t" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="v">Venue</Label>
              <Input id="v" value={draft.venue} onChange={(e) => setDraft({ ...draft, venue: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="s">Starts</Label>
                <Input
                  id="s"
                  type="datetime-local"
                  value={draft.starts_at}
                  onChange={(e) => setDraft({ ...draft, starts_at: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="e">Ends</Label>
                <Input
                  id="e"
                  type="datetime-local"
                  value={draft.ends_at}
                  onChange={(e) => setDraft({ ...draft, ends_at: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="d">Description</Label>
              <Textarea
                id="d"
                rows={4}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </div>

            {/* Event Format Settings */}
            <div className="border-t border-border pt-3">
              <div className="mb-3">
                <Label htmlFor="attendance-mode">Event format</Label>
                <select
                  id="attendance-mode"
                  value={draft.attendance_mode}
                  onChange={(e) => setDraft({ ...draft, attendance_mode: e.target.value as "onsite" | "online" | "hybrid" })}
                  className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="onsite">Physical / In-person</option>
                  <option value="online">Online</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>

              {(draft.attendance_mode === "online" || draft.attendance_mode === "hybrid") && (
                <>
                  <div>
                    <Label htmlFor="platform">Meeting Platform</Label>
                    <select
                      id="platform"
                      value={draft.meeting_platform}
                      onChange={(e) => setDraft({ ...draft, meeting_platform: e.target.value as any })}
                      className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="zoom">Zoom</option>
                      <option value="teams">Microsoft Teams</option>
                      <option value="google-meet">Google Meet</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="mt-3">
                    <Label htmlFor="meeting">Meeting Link *</Label>
                    <Input
                      id="meeting"
                      type="url"
                      placeholder="https://zoom.us/j/..."
                      value={draft.meeting_link}
                      onChange={(e) => setDraft({ ...draft, meeting_link: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      {draft.attendance_mode === "hybrid"
                        ? "Hybrid events need a meeting link for online participants."
                        : "Online participants will receive this link in their confirmation email."}
                    </p>
                  </div>
                </>
              )}
            </div>
            <div>
              <Label htmlFor="img">Cover Image</Label>
              <div className="flex gap-2">
                <Input
                  id="img"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploading}
                  className="flex-1"
                />
              </div>
              {draft.cover_image_url && (
                <div className="mt-2">
                  <img src={draft.cover_image_url} alt="Cover" className="h-20 w-full rounded object-cover" />
                </div>
              )}
            </div>

            {/* Location Section */}
            <div className="border-t border-border pt-3">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setShowLocationForm(!showLocationForm)}
              >
                {showLocationForm ? "Hide Location" : "Add Location Details"}
              </Button>
            </div>

            {showLocationForm && (
              <div className="border-t border-border pt-3">
                <LocationManager
                  initialData={{
                    street_address: draft.street_address,
                    city: draft.city,
                    postal_code: draft.postal_code,
                    country: draft.country,
                    latitude: draft.latitude,
                    longitude: draft.longitude,
                    google_maps_url: draft.google_maps_url,
                  }}
                  onLocationChange={handleLocationChange}
                />
              </div>
            )}

            {editingEventId ? (
              <>
                <div className="border-t border-border pt-3">
                  <div className="mb-3 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      {autoSaving ? "Saving changes..." : "Changes saved"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button type="button" variant="outline" onClick={cancelEdit}>
                      Cancel
                    </Button>
                    <Button type="button" onClick={publishEvent} className="bg-green-600 hover:bg-green-700">
                      <Send className="mr-2 h-4 w-4" /> Publish
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <Button type="submit">
                <Plus className="mr-2 h-4 w-4" /> Create event
              </Button>
            )}
          </div>
        </form>

        <div className="space-y-3">
          {events?.map((e) => (
            <div key={e.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{e.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(e.starts_at).toLocaleString()} · {e.venue || "Venue TBA"}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => togglePublish(e.id, !e.is_published)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      e.is_published ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {e.is_published ? "Published" : "Draft"}
                  </button>
                  <button
                    onClick={() => startEdit(e)}
                    className="rounded-md border border-border px-3 py-1 text-xs hover:bg-accent flex items-center gap-1"
                  >
                    <Edit2 className="h-3 w-3" /> Edit
                  </button>
                  <button
                    onClick={() => setSelected(selected === e.id ? null : e.id)}
                    className="rounded-md border border-border px-3 py-1 text-xs"
                  >
                    {selected === e.id ? "Close" : "Packages & perks"}
                  </button>
                  <button
                    onClick={() => {
                      setQrEventId(e.id);
                      setQrEventTitle(e.title);
                      setQrDialogOpen(true);
                    }}
                    className="rounded-md border border-border px-3 py-1 text-xs hover:bg-accent flex items-center gap-1"
                  >
                    <QrCode className="h-3 w-3" /> QR
                  </button>
                  <button onClick={() => removeEvent(e.id)} className="text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {selected === e.id && detail && (
                <PackagesPanel
                  perks={detail.perks}
                  packages={detail.packages}
                  onAddPerk={addPerk}
                  onAddPackage={addPackage}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {qrEventId && (
        <QRGeneratorDialog
          eventId={qrEventId}
          eventTitle={qrEventTitle}
          open={qrDialogOpen}
          onOpenChange={setQrDialogOpen}
        />
      )}
    </StaffShell>
  );
}

type Perk = { id: string; name: string };
type Pkg = { id: string; name: string; description: string; price: number; package_perks: { perk_id: string }[] };

function PackagesPanel({
  perks,
  packages,
  onAddPerk,
  onAddPackage,
}: {
  perks: Perk[];
  packages: Pkg[];
  onAddPerk: (name: string) => void;
  onAddPackage: (f: { name: string; description: string; price: string; perkIds: string[] }) => void;
}) {
  const [perkName, setPerkName] = useState("");
  const [pkg, setPkg] = useState({ name: "", description: "", price: "0", perkIds: [] as string[] });

  return (
    <div className="mt-4 grid gap-4 border-t border-border pt-4 md:grid-cols-2">
      <div>
        <h3 className="text-sm font-semibold">Perks</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {perks.map((p) => (
            <li key={p.id} className="rounded-full bg-secondary px-3 py-1 text-xs">
              {p.name}
            </li>
          ))}
          {!perks.length && <li className="text-xs text-muted-foreground">No perks yet.</li>}
        </ul>
        <div className="mt-3 flex gap-2">
          <Input placeholder="e.g. Day 1 Lunch" value={perkName} onChange={(ev) => setPerkName(ev.target.value)} />
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              onAddPerk(perkName);
              setPerkName("");
            }}
          >
            Add
          </Button>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold">Ticket packages</h3>
        <ul className="mt-2 space-y-2">
          {packages.map((p) => (
            <li key={p.id} className="rounded-md border border-border p-2 text-xs">
              <span className="font-semibold">{p.name}</span> · KES {Number(p.price).toLocaleString()}
              <span className="ml-2 text-muted-foreground">
                {p.package_perks.map((pp) => perks.find((k) => k.id === pp.perk_id)?.name).filter(Boolean).join(", ")}
              </span>
            </li>
          ))}
          {!packages.length && <li className="text-xs text-muted-foreground">No packages yet.</li>}
        </ul>
        <div className="mt-3 grid gap-2">
          <Input placeholder="Package name" value={pkg.name} onChange={(e) => setPkg({ ...pkg, name: e.target.value })} />
          <Input
            placeholder="Description"
            value={pkg.description}
            onChange={(e) => setPkg({ ...pkg, description: e.target.value })}
          />
          <Input
            type="number"
            placeholder="Price (KES)"
            value={pkg.price}
            onChange={(e) => setPkg({ ...pkg, price: e.target.value })}
          />
          <div className="flex flex-wrap gap-2">
            {perks.map((p) => {
              const on = pkg.perkIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    setPkg({
                      ...pkg,
                      perkIds: on ? pkg.perkIds.filter((i) => i !== p.id) : [...pkg.perkIds, p.id],
                    })
                  }
                  className={`rounded-full px-3 py-1 text-xs ${
                    on ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
          <Button
            type="button"
            onClick={() => {
              onAddPackage(pkg);
              setPkg({ name: "", description: "", price: "0", perkIds: [] });
            }}
          >
            Add package
          </Button>
        </div>
      </div>
    </div>
  );
}
