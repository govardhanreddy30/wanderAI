import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapLibreViewProps {
  markers?: { lat: number; lng: number; title: string; type?: string }[];
  route?: any; // GeoJSON geometry for the route
  center?: { lat: number; lng: number };
  zoom?: number;
}

export const MapLibreView: React.FC<MapLibreViewProps> = ({
  markers = [],
  route = null,
  center = { lat: 20.5937, lng: 78.9629 },
  zoom = 4
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  useEffect(() => {
    if (!mapContainer.current) return;

    if (!map.current) {
      map.current = new maplibregl.Map({
        container: mapContainer.current,
        style: 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json',
        center: [center.lng, center.lat],
        zoom: zoom
      });
      map.current.addControl(new maplibregl.NavigationControl(), 'top-right');

      map.current.on('load', () => {
        // Initial setup for route source and layer
        if (map.current) {
          map.current.addSource('route', {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: []
              }
            }
          });

          map.current.addLayer({
            id: 'route',
            type: 'line',
            source: 'route',
            layout: {
              'line-join': 'round',
              'line-cap': 'round'
            },
            paint: {
              'line-color': '#3b82f6',
              'line-width': 5,
              'line-opacity': 0.75
            }
          });
        }
      });
    }

    return () => {
      // Cleanup on unmount
    };
  }, []);

  // Update route on map
  useEffect(() => {
    if (!map.current) return;

    const updateRoute = () => {
      const source = map.current?.getSource('route') as maplibregl.GeoJSONSource;
      if (source) {
        if (route) {
          source.setData({
            type: 'Feature',
            properties: {},
            geometry: route
          });

          // Fit map to route bounds if coordinates exist
          if (route.coordinates && route.coordinates.length > 0) {
            const bounds = route.coordinates.reduce((acc: any, coord: any) => {
              return acc.extend(coord);
            }, new maplibregl.LngLatBounds(route.coordinates[0], route.coordinates[0]));

            map.current?.fitBounds(bounds, { padding: 50 });
          }
        } else {
          source.setData({
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: [] }
          });
        }
      }
    };

    if (map.current.loaded()) {
      updateRoute();
    } else {
      map.current.on('load', updateRoute);
    }
  }, [route]);

  // Update center
  useEffect(() => {
    if (map.current && !route) {
      map.current.flyTo({ center: [center.lng, center.lat], zoom: zoom, essential: true });
    }
  }, [center, zoom, route]);

  // Update markers
  useEffect(() => {
    if (!map.current) return;

    // Clear old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    // Add new markers
    markers.forEach(markerData => {
      const el = document.createElement('div');
      el.className = 'marker';
      el.style.width = '24px';
      el.style.height = '24px';
      el.style.backgroundColor = markerData.type === 'start' ? '#3b82f6' : (markerData.type === 'end' ? '#ef4444' : '#10b981');
      el.style.borderRadius = '50%';
      el.style.border = '2px solid white';
      el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([markerData.lng, markerData.lat])
        .setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(`<h3>${markerData.title}</h3>`))
        .addTo(map.current!);
        
      markersRef.current.push(marker);
    });
  }, [markers]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={mapContainer} style={{ width: '100%', height: '100%', borderRadius: '12px' }} />
    </div>
  );
};
