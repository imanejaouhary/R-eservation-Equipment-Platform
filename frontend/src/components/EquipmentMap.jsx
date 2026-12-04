import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, RotateCcw, Search } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

// Built-in agricultural hub coordinates (Morocco & France/Europe)
const KNOWN_LOCATIONS = {
  meknes: [33.8935, -5.5473],
  meknès: [33.8935, -5.5473],
  kenitra: [34.261, -6.5802],
  kénitra: [34.261, -6.5802],
  fes: [34.0181, -5.0078],
  fès: [34.0181, -5.0078],
  rabat: [34.0209, -6.8416],
  casablanca: [33.5731, -7.5898],
  marrakech: [31.6295, -7.9811],
  agadir: [30.4278, -9.5981],
  'beni mellal': [32.3373, -6.3498],
  settat: [33.001, -7.6166],
  berrechid: [33.2655, -7.5875],
  eljadida: [33.2316, -8.5007],
  'el jadida': [33.2316, -8.5007],
  oujda: [34.6814, -1.9086],
  tanger: [35.7595, -5.834],
  tangier: [35.7595, -5.834],
  larache: [35.1932, -6.1557],
  taza: [34.2133, -4.0103],
  safi: [32.2994, -9.2372],
  chartres: [48.4439, 1.489],
  'eure-et-loir': [48.4439, 1.489],
  orleans: [47.9029, 1.9093],
  orléans: [47.9029, 1.9093],
  reims: [49.2583, 4.0317],
  tours: [47.3941, 0.6848],
  'le mans': [48.0061, 0.1996],
  toulouse: [43.6047, 1.4442],
  lyon: [45.764, 4.8357],
  bordeaux: [44.8378, -0.5792],
  nantes: [47.2184, -1.5536],
  lille: [50.6292, 3.0573],
  dijon: [47.322, 5.0415],
  amiens: [49.8941, 2.2958],
  rennes: [48.1173, -1.6778],
  strasbourg: [48.5734, 7.7521],
  beauce: [48.25, 1.65],
};

const geocodeCache = new Map();

function jitterCoord(base, seed) {
  const angle = ((seed * 137.5) % 360) * (Math.PI / 180);
  const radius = 0.008 + ((seed % 7) * 0.004);
  return [
    base[0] + Math.sin(angle) * radius,
    base[1] + Math.cos(angle) * radius,
  ];
}

function lookupKnownLocation(text) {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const [key, coords] of Object.entries(KNOWN_LOCATIONS)) {
    if (lower.includes(key)) return coords;
  }
  return null;
}

export function resolveEquipmentCoords(eq) {
  if (typeof eq.latitude === 'number' && typeof eq.longitude === 'number') {
    return [eq.latitude, eq.longitude];
  }
  const locText = eq.location || eq.city || eq.agencyCity || '';
  const known = lookupKnownLocation(locText);
  if (known) return jitterCoord(known, Number(eq.id) || 1);

  const cached = geocodeCache.get(locText.toLowerCase().trim());
  if (cached) return jitterCoord(cached, Number(eq.id) || 1);

  return null;
}

export default function EquipmentMap({
  equipments = [],
  selectedEquipment,
  onSelectEquipment,
  onOpenDetail,
  mapBounds,
  onApplyBounds,
  onClearBounds,
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);

  const [pendingBounds, setPendingBounds] = useState(null);
  const [geocodedTick, setGeocodedTick] = useState(0);

  // Geocode any unknown locations gently via OpenStreetMap Nominatim
  useEffect(() => {
    let cancelled = false;
    const missing = equipments.filter((eq) => {
      if (typeof eq.latitude === 'number' && typeof eq.longitude === 'number') return false;
      const loc = (eq.location || eq.city || eq.agencyCity || '').trim();
      if (!loc) return false;
      if (lookupKnownLocation(loc)) return false;
      return !geocodeCache.has(loc.toLowerCase());
    });

    if (missing.length === 0) return;

    const uniqueLocations = [
      ...new Set(
        missing.map((eq) => (eq.location || eq.city || eq.agencyCity || '').trim())
      ),
    ].slice(0, 5);

    (async () => {
      for (const loc of uniqueLocations) {
        if (cancelled) break;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(loc)}`
          );
          const data = await res.json();
          if (Array.isArray(data) && data[0]) {
            geocodeCache.set(loc.toLowerCase(), [
              parseFloat(data[0].lat),
              parseFloat(data[0].lon),
            ]);
            if (!cancelled) setGeocodedTick((t) => t + 1);
          } else {
            geocodeCache.set(loc.toLowerCase(), [33.8935, -5.5473]);
          }
        } catch {
          geocodeCache.set(loc.toLowerCase(), [33.8935, -5.5473]);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [equipments]);

  const points = useMemo(() => {
    return equipments
      .map((eq) => {
        const coords = resolveEquipmentCoords(eq) || jitterCoord([33.8935, -5.5473], Number(eq.id) || 1);
        return { eq, coords };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [equipments, geocodedTick]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [33.8935, -5.5473],
      zoom: 6,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    map.on('moveend', () => {
      const b = map.getBounds();
      setPendingBounds({
        north: b.getNorth(),
        south: b.getSouth(),
        east: b.getEast(),
        west: b.getWest(),
      });
    });

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Update tiles when theme changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const tileUrl = isDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    tileLayerRef.current = L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);
  }, [isDark]);

  // Render equipment price-pill markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (points.length === 0) return;

    const bounds = L.latLngBounds([]);

    points.forEach(({ eq, coords }) => {
      bounds.extend(coords);
      const isSelected = selectedEquipment?.id === eq.id;
      const priceLabel = `${eq.pricePerDay ?? 0} €`;

      const icon = L.divIcon({
        className: 'agriloc-map-marker',
        html: `<div style="
          display:inline-flex;
          align-items:center;
          justify-content:center;
          padding:4px 9px;
          border-radius:6px;
          font-size:11px;
          font-weight:700;
          white-space:nowrap;
          box-shadow:0 2px 8px rgba(0,0,0,0.28);
          border:1px solid ${isSelected ? '#16532D' : isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.12)'};
          background:${isSelected ? '#16532D' : isDark ? '#141D17' : '#ffffff'};
          color:${isSelected ? '#ffffff' : isDark ? '#f3f4f6' : '#111827'};
          transform:translate(-50%,-50%);
          cursor:pointer;
        ">${priceLabel}</div>`,
        iconSize: [0, 0],
      });

      const marker = L.marker(coords, {
        icon,
        zIndexOffset: isSelected ? 1000 : 0,
      });

      marker.on('click', () => {
        onSelectEquipment?.(eq);
      });

      const isReserved = eq.isAvailable === false;
      const popupHtml = `
        <div style="min-width:170px;font-family:system-ui,sans-serif;">
          <div style="font-weight:700;font-size:13px;color:#111827;margin-bottom:2px;">${eq.name}</div>
          <div style="font-size:11px;color:#6b7280;margin-bottom:6px;">${eq.location || 'Location not specified'}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-weight:700;font-size:12px;color:${isReserved ? '#dc2626' : '#16532D'};">${eq.pricePerDay ?? 0} €/day</span>
            ${
              isReserved
                ? '<span style="background:#fef2f2;color:#dc2626;border:1px solid #fecaca;border-radius:5px;padding:3px 8px;font-size:11px;font-weight:600;">Reserved</span>'
                : `<button data-eq-detail="${eq.id}" style="background:#16532D;color:#fff;border:none;border-radius:5px;padding:4px 8px;font-size:11px;font-weight:600;cursor:pointer;">Details</button>`
            }
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('popupopen', (e) => {
        const btn = e.popup.getElement()?.querySelector(`[data-eq-detail="${eq.id}"]`);
        if (btn) {
          btn.onclick = () => onOpenDetail?.(eq);
        }
      });

      marker.addTo(layer);
    });

    if (!mapBounds && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
    }
  }, [points, selectedEquipment?.id, isDark, mapBounds, onSelectEquipment, onOpenDetail]);

  const handleFitAll = () => {
    const map = mapRef.current;
    if (!map || points.length === 0) return;
    const bounds = L.latLngBounds(points.map((p) => p.coords));
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
    }
    setPendingBounds(null);
    onClearBounds?.();
  };

  return (
    <div className="relative rounded-lg overflow-hidden border border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-[#0F1511] mb-5">
      <div ref={containerRef} className="w-full h-72 sm:h-80 z-0" />

      {/* Top-right Map Controls */}
      <div className="absolute top-3 right-3 z-[400] flex items-center gap-2">
        {pendingBounds && (
          <button
            type="button"
            onClick={() => {
              onApplyBounds?.(pendingBounds);
              setPendingBounds(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white shadow-md transition-colors cursor-pointer"
          >
            <Search size={12} />
            Filter this area
          </button>
        )}

        {mapBounds && (
          <button
            type="button"
            onClick={handleFitAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-white dark:bg-[#141D17] text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-white/15 shadow-md hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <RotateCcw size={12} />
            Reset area
          </button>
        )}

        {!mapBounds && points.length > 0 && (
          <button
            type="button"
            onClick={handleFitAll}
            title="Fit all machines"
            className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white dark:bg-[#141D17] text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/15 shadow-md hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Crosshair size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
