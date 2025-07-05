
"use client";

import { GoogleMap, LoadScript, MarkerF } from "@react-google-maps/api";
import { useMemo } from "react";
import { Loader2 } from "lucide-react";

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

const defaultCenter = {
  lat: 37.7749, // San Francisco
  lng: -122.4194,
};

export function RestaurantMap({ latitude, longitude, restaurantName }: RestaurantMapProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  const center = useMemo(() => {
    if (latitude && longitude) {
      return { lat: latitude, lng: longitude };
    }
    return defaultCenter; // Fallback center if no coordinates
  }, [latitude, longitude]);

  if (!apiKey || apiKey === "YOUR_GOOGLE_MAPS_API_KEY_HERE") {
    return (
      <div className="flex flex-col items-center justify-center h-[400px] bg-muted/50 rounded-lg p-4 text-center border border-dashed border-destructive">
        <p className="text-destructive font-semibold">Google Maps Configuration Error</p>
        <p className="text-sm text-muted-foreground mt-1">
          Please add a valid `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` to the `.env` file and ensure billing is enabled for the Google Cloud project.
        </p>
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
