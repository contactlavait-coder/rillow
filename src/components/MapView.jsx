import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import { pinPrice, money, area as fmtArea, roomsLabel } from '../lib/format';
import { IcShield } from './Icons';

/** Price-label pin. Built as a divIcon so it can be styled with plain CSS. */
function makeIcon(l, lang, state) {
  const label = pinPrice(l.price, l.dealType, lang);
  const cls = ['rl-pin', state === 'active' ? 'is-active' : '', state === 'seen' ? 'is-seen' : ''].filter(Boolean).join(' ');
  return L.divIcon({
    className: 'rl-pin-wrap',
    html: `<span class="${cls}">${label}</span>`,
    iconSize: [58, 26],
    iconAnchor: [29, 26],
    popupAnchor: [0, -26],
  });
}

function FitBounds({ items, fitKey }) {
  const map = useMap();
  useEffect(() => {
    if (!items.length) return;
    const b = L.latLngBounds(items.map((l) => [l.lat, l.lng]));
    map.fitBounds(b, { padding: [56, 56], maxZoom: 15, animate: false });
  }, [fitKey, map]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/**
 * Reports the viewport rectangle upward, but only when it has actually moved.
 * Leaflet emits `moveend` for programmatic fits and for sub-pixel nudges; left
 * ungated, each one sets state in the parent, and the resulting render churn
 * starves React's route transitions — navigation stops committing.
 */
function BoundsWatcher({ onBoundsChange }) {
  const last = useRef(null);
  useMapEvents({
    moveend: (e) => {
      if (!onBoundsChange) return;
      const b = e.target.getBounds();
      const next = { north: b.getNorth(), south: b.getSouth(), east: b.getEast(), west: b.getWest() };
      const prev = last.current;
      const same = prev
        && Math.abs(prev.north - next.north) < 1e-5
        && Math.abs(prev.south - next.south) < 1e-5
        && Math.abs(prev.east - next.east) < 1e-5
        && Math.abs(prev.west - next.west) < 1e-5;
      if (same) return;
      last.current = next;
      onBoundsChange(next);
    },
  });
  return null;
}

/** Keeps the map centred on the listing when it changes (detail page). */
function Recenter({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, zoom ?? map.getZoom(), { animate: false });
  }, [center?.[0], center?.[1], zoom, map]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/**
 * At country zoom every pin lands on top of every other pin, so below the
 * cluster threshold we collapse to one marker per city carrying a count.
 * Clicking a cluster flies into that city, where individual pins take over.
 */
const CLUSTER_BELOW_ZOOM = 9;

function clusterIcon(count) {
  return L.divIcon({
    className: 'rl-cluster-wrap',
    html: `<span class="rl-cluster">${count}</span>`,
    iconSize: [46, 30],
    iconAnchor: [23, 15],
  });
}

function ZoomWatcher({ onZoom }) {
  const map = useMap();
  useEffect(() => { onZoom(map.getZoom()); }, [map, onZoom]);
  useMapEvents({ zoomend: (e) => onZoom(e.target.getZoom()) });
  return null;
}

function ClusterLayer({ items, onHover }) {
  const map = useMap();
  const groups = useMemo(() => {
    const m = new Map();
    items.forEach((l) => {
      const g = m.get(l.cityId) || { cityId: l.cityId, city: l.city, cityEn: l.cityEn, lat: 0, lng: 0, n: 0 };
      g.lat += l.lat; g.lng += l.lng; g.n += 1;
      m.set(l.cityId, g);
    });
    return [...m.values()].map((g) => ({ ...g, lat: g.lat / g.n, lng: g.lng / g.n }));
  }, [items]);

  return groups.map((g) => (
    <Marker
      key={g.cityId}
      position={[g.lat, g.lng]}
      icon={clusterIcon(g.n)}
      eventHandlers={{
        click: () => map.flyTo([g.lat, g.lng], 11, { duration: 0.6 }),
        mouseover: () => onHover?.(null),
      }}
    >
      <Popup autoPan={false}>
        <div className="p-3">
          <p className="text-[15px] font-extrabold text-ink">{g.city}</p>
          <p className="mt-0.5 text-[13px] text-ink-mute">{g.n}</p>
        </div>
      </Popup>
    </Marker>
  ));
}

export default function MapView({
  items = [],
  activeId = null,
  seenIds = null,
  onHover,
  onBoundsChange,
  center,
  zoom = 11,
  fitKey = '',
  scrollWheelZoom = true,
  className = '',
  showPopups = true,
}) {
  const { t, lang, f } = useI18n();
  const markerRefs = useRef({});
  // `zoom` is the initial-view prop; `viewZoom` is what the user is actually on.
  const [viewZoom, setViewZoom] = useState(null);
  const onZoom = useCallback((z) => setViewZoom(z), []);

  // Only cluster when the view actually spans more than one city.
  const cityCount = useMemo(() => new Set(items.map((l) => l.cityId)).size, [items]);
  const clustered = cityCount > 1 && viewZoom !== null && viewZoom < CLUSTER_BELOW_ZOOM;

  const fallbackCenter = useMemo(() => {
    if (center) return center;
    if (items.length) {
      const lat = items.reduce((s, l) => s + l.lat, 0) / items.length;
      const lng = items.reduce((s, l) => s + l.lng, 0) / items.length;
      return [lat, lng];
    }
    return [55.7522, 37.6156];
  }, [center, items]);

  // Open the popup for whichever card the user is hovering in the list.
  useEffect(() => {
    if (!activeId || !showPopups) return;
    const m = markerRefs.current[activeId];
    if (m) m.openPopup();
  }, [activeId, showPopups]);

  return (
    <MapContainer
      center={fallbackCenter}
      zoom={zoom}
      scrollWheelZoom={scrollWheelZoom}
      className={`h-full w-full ${className}`}
      preferCanvas
      zoomControl
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <ZoomWatcher onZoom={onZoom} />
      {items.length > 1 && <FitBounds items={items} fitKey={fitKey || String(items.length)} />}
      {center && <Recenter center={center} zoom={zoom} />}
      <BoundsWatcher onBoundsChange={onBoundsChange} />

      {clustered && <ClusterLayer items={items} onHover={onHover} />}

      {!clustered && items.map((l) => {
        const state = l.id === activeId ? 'active' : seenIds?.has?.(l.id) ? 'seen' : '';
        return (
          <Marker
            key={l.id}
            position={[l.lat, l.lng]}
            icon={makeIcon(l, lang, state)}
            ref={(el) => { if (el) markerRefs.current[l.id] = el; }}
            eventHandlers={{
              mouseover: () => onHover?.(l.id),
              mouseout: () => onHover?.(null),
            }}
            zIndexOffset={state === 'active' ? 1000 : 0}
          >
            {showPopups && (
              <Popup autoPan closeButton>
                <Link to={`/listing/${l.slug}`} className="block">
                  <div className="relative">
                    <img src={l.photos[0]} alt="" className="h-32 w-full object-cover" />
                    {l.transparency.docsVerified && (
                      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-good">
                        <IcShield width={11} height={11} />{t('card.verified')}
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-[17px] font-extrabold text-ink">
                      {money(l.price)}
                      {l.dealType === 'rent' && <span className="text-[12px] font-medium text-ink-mute">{t('card.perMonth')}</span>}
                    </p>
                    <p className="mt-0.5 text-[13px] text-ink-soft">
                      {roomsLabel(l.rooms, lang)} · {fmtArea(l.area, lang)}
                      {l.floor ? ` · ${l.floor}/${l.floors} ${t('common.floor')}` : ''}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-ink-mute">{f(l, 'address')}</p>
                    <span className="mt-2 inline-block text-[13px] font-semibold text-brand-700">{t('cta.more')} →</span>
                  </div>
                </Link>
              </Popup>
            )}
          </Marker>
        );
      })}
    </MapContainer>
  );
}
