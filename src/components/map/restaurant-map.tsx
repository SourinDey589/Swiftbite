
"use client";

import { GoogleMap, LoadScript, MarkerF } from "@react-google-maps/api";
import { useMemo } from "react";
import { Loader2, AlertTriangle } from "lucide-react";

interface RestaurantMapProps {
  latitude?: number;
  longitude?: number;
  restaurantName?: string;
}

const mapContainerStyle = {
  height: "400px",
  width: "100%",
  borderRadius: "0.5rem", // Matching ShadCN --radius
  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)", // Soft shadow
};

// Default center changed to Rome, Italy.
const defaultCenter = {
  lat: 41.9028,
  lng: 12.4964,
};

export function RestaurantMap({ latitude, longitude, restaurantName }: RestaurantMapProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  const center = useMemo(() => {
    if (latitude && longitude) {
      return { lat: latitude, lng: longitude };
    }
    return defaultCenter; // Fallback center if no coordinates
  }, [latitude, longitude]);

  if (!apiKey || apiKey.includes("YOUR_KEY_HERE") || apiKey === "GOOGLE_API_KEY") {
    return (
      <div className="flex flex-col items-center justify-center h-[400px] bg-muted/50 rounded-lg p-4 text-center border border-dashed border-destructive">
        <AlertTriangle className="h-8 w-8 text-destructive mb-3" />
        <p className="text-destructive font-semibold">Google Maps Configuration Error</p>
        <div className="text-sm text-muted-foreground mt-2 text-left space-y-1">
          <p>The map cannot be displayed. Please check the following in your Google Cloud Console:</p>
          <ul className="list-disc list-inside mt-1">
             <li>A valid `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is in the `.env` file.</li>
             <li>The "Maps JavaScript API" is enabled for your project.</li>
             <li>Billing is enabled for your Google Cloud project.</li>
             <li>The API key has no restrictions, or the referrer URLs are correctly set up for this domain.</li>
          </ul>
        </div>
      </div>
    );
  }
  
  if (!latitude || !longitude) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px] bg-muted/50 rounded-lg p-4 text-center border border-dashed">
        <p className="font-semibold">Location Not Available</p>
        <p className="text-sm text-muted-foreground mt-1">
          This restaurant does not have location coordinates set.
        </p>
      </div>
    );
  }


  return (
    <LoadScript googleMapsApiKey={apiKey} loadingElement={<div className="h-[400px] flex items-center justify-center bg-muted rounded-lg"><Loader2 className="h-8 w-8 animate-spin text-primary"/></div>}>
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={center}
        zoom={15} // Adjust zoom level as needed
        options={{
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
          // You can customize map styles here if desired
        }}
      >
        <MarkerF position={center} title={restaurantName || "Restaurant Location"} />
      </GoogleMap>
    </LoadScript>
  );
}
