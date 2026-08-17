import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QrCode, Download, Copy } from "lucide-react";
import { toast } from "sonner";
import { generateGuestRegistrationUrl, generateQRCodeDataUrl } from "@/lib/qr-guest";

interface QRGeneratorDialogProps {
  eventId: string;
  eventTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QRGeneratorDialog({ eventId, eventTitle, open, onOpenChange }: QRGeneratorDialogProps) {
  const [qrCount, setQrCount] = useState("10");
  const [loading, setLoading] = useState(false);
  const [qrCodes, setQrCodes] = useState<{ id: string; url: string; dataUrl: string }[]>([]);

  async function generateQRCodes() {
    const count = Math.min(Math.max(parseInt(qrCount) || 1, 1), 100);
    setLoading(true);

    try {
      const registrationUrl = generateGuestRegistrationUrl(eventId);
      const codes = [];

      for (let i = 0; i < count; i++) {
        const dataUrl = await generateQRCodeDataUrl(registrationUrl);
        codes.push({
          id: `qr-${Date.now()}-${i}`,
          url: registrationUrl,
          dataUrl,
        });
      }

      setQrCodes(codes);
      toast.success(`Generated ${count} QR codes`);
    } catch (error) {
      toast.error("Failed to generate QR codes");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  function downloadAllQRCodes() {
    const printWindow = window.open("", "", "height=800,width=800");
    if (!printWindow) {
      toast.error("Failed to open print window");
      return;
    }

    let html = `
      <html>
        <head>
          <title>${eventTitle} - Guest Registration QR Codes</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .qr-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
            .qr-item { border: 1px solid #ccc; padding: 15px; text-align: center; page-break-inside: avoid; }
            .qr-item img { width: 200px; height: 200px; }
            .qr-text { margin-top: 10px; font-size: 12px; word-break: break-all; }
            @media print { body { padding: 0; } .qr-item { page-break-inside: avoid; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${eventTitle}</h1>
            <p>Guest Registration QR Codes</p>
            <p>Scan to register for the event</p>
          </div>
          <div class="qr-grid">
    `;

    qrCodes.forEach((qr) => {
      html += `
        <div class="qr-item">
          <img src="${qr.dataUrl}" alt="QR Code"/>
          <div class="qr-text">Scan to register</div>
        </div>
      `;
    });

    html += `
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  }

  function copyRegistrationLink() {
    const url = generateGuestRegistrationUrl(eventId);
    navigator.clipboard.writeText(url);
    toast.success("Registration link copied");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5" />
            Generate Guest Registration QR Codes
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground mb-2">
              Generate printable QR codes for guests who haven't registered yet. They can scan the QR code to register for "{eventTitle}".
            </p>
          </div>

          {!qrCodes.length ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="count">Number of QR codes to generate (1-100)</Label>
                <Input
                  id="count"
                  type="number"
                  min="1"
                  max="100"
                  value={qrCount}
                  onChange={(e) => setQrCount(e.target.value)}
                  className="mt-1"
                />
              </div>
              <Button onClick={generateQRCodes} disabled={loading} className="w-full">
                {loading ? "Generating..." : "Generate QR Codes"}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-blue-50 p-3 rounded text-sm text-blue-900">
                Generated {qrCodes.length} QR code(s) pointing to the registration page.
              </div>

              <div className="grid grid-cols-2 gap-4 max-h-96 overflow-y-auto">
                {qrCodes.map((qr) => (
                  <div key={qr.id} className="border rounded p-2 text-center">
                    <img src={qr.dataUrl} alt="QR" className="w-full h-auto" />
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <Button onClick={downloadAllQRCodes} variant="default" className="w-full">
                  <Download className="mr-2 h-4 w-4" />
                  Print All QR Codes
                </Button>
                <Button onClick={copyRegistrationLink} variant="outline" className="w-full">
                  <Copy className="mr-2 h-4 w-4" />
                  Copy Registration Link
                </Button>
                <Button onClick={() => setQrCodes([])} variant="outline" className="w-full">
                  Generate More
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
