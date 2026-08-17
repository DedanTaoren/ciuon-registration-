import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Phone, Mail } from "lucide-react";

export interface EventLocationData {
  street_address?: string;
  city?: string;
  postal_code?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  google_maps_url?: string;
  phone?: string;
  email?: string;
}

interface EventLocationDisplayProps {
  location: EventLocationData;
}

export function EventLocationDisplay({ location }: EventLocationDisplayProps) {
  // Generate Google Maps embed URL
  const generateMapsEmbed = () => {
    if (!location.latitude || !location.longitude) return null;
    return `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3988.8216!2d${location.longitude}!3d${location.latitude}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2z${location.latitude}%2C${location.longitude}!5e0!3m2!1sen!2ske!4v`;
  };

  // Build full address
  const fullAddress = [
    location.street_address,
    location.city,
    location.postal_code,
    location.country,
  ]
    .filter(Boolean)
    .join(", ");

  if (!fullAddress && !location.latitude) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Location Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-red-500" />
            Event Location
          </CardTitle>
          <CardDescription>Where the event will be held</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Address Display */}
          {fullAddress && (
            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-sm font-semibold mb-2">Full Address</p>
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {fullAddress}
              </p>
            </div>
          )}

          {/* Contact Details */}
          {(location.phone || location.email) && (
            <div className="space-y-3">
              {location.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-slate-500" />
                  <a href={`tel:${location.phone}`} className="text-sm text-blue-600 hover:underline">
                    {location.phone}
                  </a>
                </div>
              )}
              {location.email && (
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-slate-500" />
                  <a href={`mailto:${location.email}`} className="text-sm text-blue-600 hover:underline">
                    {location.email}
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Google Maps Link */}
          {location.google_maps_url && (
            <div className="pt-2">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => window.open(location.google_maps_url, "_blank")}
              >
                <MapPin className="w-4 h-4 mr-2" />
                Open in Google Maps
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Map Preview */}
      {generateMapsEmbed() && (
        <div className="w-full h-96 rounded-lg overflow-hidden border border-slate-200">
          <iframe
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            src={generateMapsEmbed()}
            title="Event Location Map"
          />
        </div>
      )}
    </div>
  );
}
