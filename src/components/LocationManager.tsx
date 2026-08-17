import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Loader } from "lucide-react";

export interface LocationData {
  street_address: string;
  city: string;
  postal_code: string;
  country: string;
  latitude?: number;
  longitude?: number;
  google_maps_url?: string;
}

interface LocationManagerProps {
  initialData?: LocationData;
  onLocationChange: (location: LocationData) => void;
}

export function LocationManager({ initialData, onLocationChange }: LocationManagerProps) {
  const [location, setLocation] = useState<LocationData>(
    initialData || {
      street_address: "Arboretum Drive (Arboretum Road), Chiromo Campus",
      city: "Nairobi",
      postal_code: "00100",
      country: "Kenya",
      latitude: -1.2627,
      longitude: 36.8015,
    }
  );

  const [isGeocoding, setIsGeocoding] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Geocode address using OpenStreetMap Nominatim (free, no API key needed)
  const geocodeAddress = async () => {
    if (!location.street_address || !location.city) {
      alert("Please enter at least street address and city");
      return;
    }

    setIsGeocoding(true);
    try {
      const query = `${location.street_address}, ${location.city}, ${location.country}`;
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`
      );

      const results = await response.json();

      if (results.length > 0) {
        const result = results[0];
        const updatedLocation = {
          ...location,
          latitude: parseFloat(result.lat),
          longitude: parseFloat(result.lon),
          google_maps_url: `https://www.google.com/maps/search/${encodeURIComponent(query)}`,
        };

        setLocation(updatedLocation);
        onLocationChange(updatedLocation);
        alert("Location found and coordinates updated!");
      } else {
        alert("Location not found. Please check the address.");
      }
    } catch (error) {
      console.error("Geocoding error:", error);
      alert("Error finding location. Please try again.");
    } finally {
      setIsGeocoding(false);
    }
  };

  // Generate Google Maps embed URL
  const generateMapsEmbed = () => {
    if (!location.latitude || !location.longitude) return null;
    return `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3988.8216!2d${location.longitude}!3d${location.latitude}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2z${location.latitude}%2C${location.longitude}!5e0!3m2!1sen!2ske!4v`;
  };

  const handleChange = (field: keyof LocationData, value: string | number) => {
    const updatedLocation = { ...location, [field]: value };
    setLocation(updatedLocation);
    onLocationChange(updatedLocation);
  };

  return (
    <div className="space-y-6">
      {/* Location Input Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Event Location
          </CardTitle>
          <CardDescription>Add the event venue address and coordinates</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="street_address">Street Address *</Label>
              <Input
                id="street_address"
                value={location.street_address}
                onChange={(e) => handleChange("street_address", e.target.value)}
                placeholder="e.g., Arboretum Drive, Chiromo Campus"
              />
            </div>

            <div>
              <Label htmlFor="city">City *</Label>
              <Input
                id="city"
                value={location.city}
                onChange={(e) => handleChange("city", e.target.value)}
                placeholder="e.g., Nairobi"
              />
            </div>

            <div>
              <Label htmlFor="postal_code">Postal Code</Label>
              <Input
                id="postal_code"
                value={location.postal_code}
                onChange={(e) => handleChange("postal_code", e.target.value)}
                placeholder="e.g., 00100"
              />
            </div>

            <div>
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                value={location.country}
                onChange={(e) => handleChange("country", e.target.value)}
                placeholder="e.g., Kenya"
              />
            </div>
          </div>

          {/* Geocoding Button */}
          <Button
            onClick={geocodeAddress}
            disabled={isGeocoding}
            className="w-full md:w-auto"
            variant="outline"
          >
            {isGeocoding && <Loader className="w-4 h-4 mr-2 animate-spin" />}
            {isGeocoding ? "Finding coordinates..." : "Find Coordinates"}
          </Button>

          {/* Coordinates Display */}
          {location.latitude && location.longitude && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
              <div>
                <Label className="text-sm font-semibold">Latitude</Label>
                <p className="text-sm text-slate-600">{location.latitude.toFixed(6)}</p>
              </div>
              <div>
                <Label className="text-sm font-semibold">Longitude</Label>
                <p className="text-sm text-slate-600">{location.longitude.toFixed(6)}</p>
              </div>
            </div>
          )}

          {/* Google Maps URL */}
          {location.google_maps_url && (
            <div className="p-4 bg-blue-50 rounded-lg">
              <Label className="text-sm font-semibold">Google Maps URL</Label>
              <a
                href={location.google_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-600 hover:underline break-all"
              >
                {location.google_maps_url}
              </a>
            </div>
          )}

          {/* Preview Button */}
          {location.latitude && location.longitude && (
            <Button onClick={() => setShowPreview(!showPreview)} variant="secondary" className="w-full">
              {showPreview ? "Hide Map Preview" : "Show Map Preview"}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Google Maps Preview */}
      {showPreview && generateMapsEmbed() && (
        <Card>
          <CardHeader>
            <CardTitle>Map Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="w-full h-96 rounded-lg overflow-hidden">
              <iframe
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                allowFullScreen
                src={generateMapsEmbed()}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Full Address Display */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Full Address</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600 whitespace-pre-wrap">
            {location.street_address}
            {"\n"}
            {location.city} {location.postal_code}
            {"\n"}
            {location.country}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
