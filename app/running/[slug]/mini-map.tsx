"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface Point {
  lat: number;
  lon: number;
  ele: number;
}

export default function MiniMap({
  points,
  hoveredIndex,
}: {
  points: Point[];
  hoveredIndex: number | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current || points.length === 0) return;

    if (mapRef.current) mapRef.current.remove();

    const map = L.map(containerRef.current, {
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: false,
    });

    // CARTO started watermarking tiles fetched without an API key, so the
    // basemap is Esri's Light Gray Canvas: same pale grey, no key, no account.
    // It ships label-free, with place names in a separate reference layer, and
    // only renders to z16 — past that Leaflet upscales rather than capping zoom.
    const esri = (service: string) =>
      L.tileLayer(
        `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${service}/MapServer/tile/{z}/{y}/{x}`,
        {
          attribution:
            '&copy; <a href="https://www.esri.com/">Esri</a> &copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
          maxNativeZoom: 16,
          maxZoom: 19,
        }
      ).addTo(map);

    esri("World_Light_Gray_Base");
    esri("World_Light_Gray_Reference");

    const latLngs = points.map((p) => [p.lat, p.lon] as [number, number]);

    L.polyline(latLngs, {
      color: "#000",
      weight: 3,
      opacity: 0.6,
    }).addTo(map);

    L.circleMarker(latLngs[0], {
      radius: 5,
      fillColor: "#000",
      fillOpacity: 1,
      color: "#fafaf9",
      weight: 2,
    }).addTo(map);

    L.circleMarker(latLngs[latLngs.length - 1], {
      radius: 5,
      fillColor: "#fafaf9",
      fillOpacity: 1,
      color: "#000",
      weight: 2,
    }).addTo(map);

    const marker = L.circleMarker([0, 0], {
      radius: 5,
      fillColor: "#e00",
      fillOpacity: 0,
      color: "#fff",
      weight: 2,
      opacity: 0,
    } as L.CircleMarkerOptions).addTo(map);
    markerRef.current = marker;

    map.fitBounds(L.latLngBounds(latLngs), { padding: [20, 20] });
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [points]);

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;
    if (hoveredIndex !== null && hoveredIndex < points.length) {
      const p = points[hoveredIndex];
      marker.setLatLng([p.lat, p.lon]);
      marker.setStyle({ opacity: 1, fillOpacity: 1 });
    } else {
      marker.setStyle({ opacity: 0, fillOpacity: 0 });
    }
  }, [hoveredIndex, points]);

  return <div ref={containerRef} className="w-full h-full" />;
}
