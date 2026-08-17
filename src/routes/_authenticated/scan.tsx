import { useEffect, useRef, useState, useCallback } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { StaffShell } from "@/components/app/StaffShell";
import { CheckinPanel } from "@/components/app/CheckinPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/scan")({
  head: () => ({
    meta: [
      { title: "QR check-in scanner — CI UoN Events" },
      { name: "description", content: "Scan attendee QR codes to check in and redeem event perks." },
      { property: "og:title", content: "QR check-in scanner — CI UoN Events" },
      { property: "og:description", content: "Mobile scanner for attendee check-in and perk redemption." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ScanPage,
});

function ScanPage() {
  const [regId, setRegId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [cameraAvailable, setCameraAvailable] = useState<boolean | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ id: string; reg_code: string; first_name: string; last_name: string }[]>([]);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);

  const getCameraConstraints = () => [
    { video: { facingMode: { ideal: "environment" } } },
    { video: { facingMode: { ideal: "user" } } },
    { video: true },
  ];

  // Check camera availability on mount
  useEffect(() => {
    (async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraAvailable(false);
          return;
        }
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasCamera = devices.some(device => device.kind === 'videoinput');
        setCameraAvailable(hasCamera);
      } catch (error) {
        setCameraAvailable(true);
      }
    })();
  }, []);

  const lookupCode = useCallback(async (code: string) => {
    const clean = code.trim().toUpperCase().split("/").pop() ?? "";
    const { data } = await supabase.from("registrations").select("id").eq("reg_code", clean).maybeSingle();
    if (!data) { toast.error(`No registration found for ${clean}`); return; }
    setRegId(data.id);
    toast.success("Registration found");
  }, []);

  useEffect(() => {
    if (!scanning) return;
    let active = true;
    let started = false;
    (async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error("Camera API not supported in this browser.");
        }

        let stream: MediaStream | null = null;
        for (const constraints of getCameraConstraints()) {
          try {
            stream = await navigator.mediaDevices.getUserMedia(constraints as MediaTrackConstraints);
            break;
          } catch {
            stream = null;
          }
        }

        if (!stream) {
          throw new Error("Camera permission denied or no camera available.");
        }

        stream.getTracks().forEach(track => track.stop());

        const { Html5Qrcode } = await import("html5-qrcode");
        if (!active) return;

        const scanner = new Html5Qrcode("qr-reader");
        scannerRef.current = scanner as unknown as { stop: () => Promise<void>; clear: () => void };

        const cameraConfig = { facingMode: { ideal: "environment" } };
        await scanner.start(
          cameraConfig,
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (text) => {
            lookupCode(text);
            setScanning(false);
          },
          () => {},
        );

        if (active) {
          started = true;
          toast.success("Camera started");
        }
      } catch (error: any) {
        if (active) {
          console.error("Scanner error:", error);
          const errorMsg = error?.message || String(error);

          if (errorMsg.includes("NotAllowedError") || errorMsg.includes("Permission denied") || errorMsg.includes("permission denied")) {
            toast.error("Camera permission denied. Please allow camera access and retry.");
          } else if (errorMsg.includes("NotFoundError") || errorMsg.includes("no camera") || errorMsg.includes("no device")) {
            toast.error("No camera device found. Use manual search instead.");
          } else if (errorMsg.includes("NotSupportedError")) {
            toast.error("Camera API not supported in this browser. Use manual search instead.");
          } else if (errorMsg.includes("NotReadableError")) {
            toast.error("Camera is in use by another application. Use manual search instead.");
          } else {
            toast.error("Could not access the camera. Use manual search instead.");
          }
          setScanning(false);
        }
      }
    })();
    return () => {
      active = false;
      const s = scannerRef.current;
      scannerRef.current = null;
      if (started && s) {
        s.stop().then(() => s.clear()).catch((err) => console.error("Cleanup error:", err));
      }
    };
  }, [scanning, lookupCode]);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const { data } = await supabase
      .from("registrations")
      .select("id, reg_code, first_name, last_name")
      .or(`reg_code.ilike.%${q}%,first_name.ilike.%${q}%,last_name.ilike.%${q}%,email.ilike.%${q}%`)
      .limit(20);
    setResults(data ?? []);
    if (!data?.length) toast.error("No matching attendees");
  }

  return (
    <StaffShell title="Check-in scanner">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold">Scan QR code</h2>
          
          {cameraAvailable === false && (
            <div className="mt-3 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-800">
              <p className="font-semibold">Camera not available</p>
              <p className="text-xs mt-1">Use manual search below to find attendees. Make sure:</p>
              <ul className="text-xs mt-2 ml-4 list-disc space-y-1">
                <li>Camera is connected and enabled</li>
                <li>Browser has camera permission</li>
                <li>Site uses HTTPS or localhost</li>
              </ul>
            </div>
          )}
          
          <div id="qr-reader" className="mt-4 overflow-hidden rounded-lg" />
          
          <Button 
            className="mt-4 w-full" 
            onClick={() => setScanning((s) => !s)}
            disabled={cameraAvailable === false}
          >
            {scanning ? "Stop camera" : cameraAvailable === false ? "Camera unavailable" : "Start camera"}
          </Button>

          <form onSubmit={search} className="mt-6 border-t border-border pt-4">
            <h2 className="text-base font-semibold">Manual search</h2>
            <p className="text-xs text-muted-foreground">Search by name, email or registration ID.</p>
            <div className="mt-3 flex gap-2">
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Jane / CI-XXXX" />
              <Button type="submit" variant="secondary">
                Search
              </Button>
            </div>
            <ul className="mt-3 space-y-1">
              {results.map((r) => (
                <li key={r.id}>
                  <button
                    onClick={() => setRegId(r.id)}
                    className="w-full rounded-md border border-border px-3 py-2 text-left text-sm hover:bg-accent"
                  >
                    {r.first_name} {r.last_name} — {r.reg_code}
                  </button>
                </li>
              ))}
            </ul>
          </form>
        </div>

        <div>{regId ? <CheckinPanel registrationId={regId} onClose={() => setRegId(null)} /> : (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Scan a ticket or search for an attendee to begin.
          </p>
        )}</div>
      </div>
    </StaffShell>
  );
}
