// This component renders posts on a Google Map (when API key is set) or interactive Dhaka area map.
import { useEffect, useState } from "react";
import { CATEGORY_STYLE, googleDirectionsLink, googleMapsLink } from "../constants";
import { loadGoogleMaps } from "../googleMapsLoader";

const BOUNDS = { minLat: 23.72, maxLat: 23.89, minLng: 90.35, maxLng: 90.47 };

// This function converts latitude and longitude into percentage positions inside the map board.
function toPercent(lat, lng) {
  const x = ((Number(lng) - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 100;
  const y = ((BOUNDS.maxLat - Number(lat)) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100;
  return {
    left: `${Math.max(6, Math.min(94, x))}%`,
    top: `${Math.max(8, Math.min(92, y))}%`,
  };
}

export default function MapBoard({ posts, areas, userArea, onChangeUserArea, onOpenPost }) {
  const [selectedId, setSelectedId] = useState(posts[0]?._id || "");
  const [googleMapReady, setGoogleMapReady] = useState(false);
  const selected = posts.find((p) => p._id === selectedId) || posts[0] || null;
  const origin = areas.find((a) => a.name === userArea) || areas[0];
  const originPos = origin ? toPercent(origin.lat, origin.lng) : null;

  useEffect(() => {
    let active = true;
    loadGoogleMaps().then((maps) => {
      const container = document.getElementById("mm-google-map");
      if (!active || !maps || !container) return;
      setGoogleMapReady(true);
      const center = origin ? { lat: origin.lat, lng: origin.lng } : { lat: 23.7726, lng: 90.4253 };
      const map = new maps.Map(container, { center, zoom: 12 });
      if (origin) {
        new maps.Marker({ position: center, map, title: `Your area: ${origin.name}`, label: "You" });
      }
      posts.forEach((post) => {
        const marker = new maps.Marker({
          position: { lat: Number(post.lat), lng: Number(post.lng) },
          map,
          title: `${post.category}: ${post.title}`,
        });
        marker.addListener("click", () => setSelectedId(post._id));
      });
    });
    return () => { active = false; };
  }, [posts, userArea]);

  return (
    <section className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-4 rounded-3xl border border-kd-line bg-white p-5 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Dhaka & BRACU Mate Map</h2>
            <p className="text-xs text-kd-mute">Select your reference area to measure distance and click any pin.</p>
          </div>
          <select
            aria-label="Your chosen area"
            value={userArea}
            onChange={(e) => onChangeUserArea(e.target.value)}
            className="min-h-10 rounded-xl border border-kd-line px-3 text-sm"
          >
            {areas.map((a) => <option key={a.name} value={a.name}>From: {a.name}</option>)}
          </select>
        </div>

        <div id="mm-google-map" className={googleMapReady ? "h-96 w-full overflow-hidden rounded-2xl border border-kd-line" : "hidden"} />

        {!googleMapReady && (
        <div className="relative h-96 w-full overflow-hidden rounded-2xl border border-kd-line bg-gradient-to-br from-emerald-50 via-white to-amber-50">
          <div className="absolute inset-0 opacity-25" style={{ backgroundImage: "radial-gradient(#07803f 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
          {originPos && (
            <div style={originPos} className="absolute -translate-x-1/2 -translate-y-1/2 text-center">
              <span className="inline-block rounded-full bg-kd-ink px-2.5 py-1 text-[11px] font-bold text-white shadow">
                You: {origin.name}
              </span>
            </div>
          )}

          {posts.map((post) => {
            const pos = toPercent(post.lat, post.lng);
            const active = selected && selected._id === post._id;
            const ring = active ? "ring-4 ring-kd-green scale-105" : "";
            return (
              <button
                key={post._id}
                type="button"
                onClick={() => setSelectedId(post._id)}
                style={pos}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-1 text-xs font-semibold shadow transition ${CATEGORY_STYLE[post.category] || "bg-white"} ${ring}`}
              >
                {post.category}: {post.area}
                {post.distanceKm !== null && post.distanceKm !== undefined ? ` (${post.distanceKm} km)` : ""}
              </button>
            );
          })}

          {posts.length === 0 && (
            <div className="grid h-full place-items-center text-sm text-kd-mute">No active posts match your current filters.</div>
          )}
        </div>
        )}

        {posts.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {posts.map((post) => (
              <button
                key={post._id}
                type="button"
                onClick={() => setSelectedId(post._id)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${selected?._id === post._id ? "border-kd-green-deep bg-kd-green-tint text-kd-green-deep" : "border-kd-line bg-neutral-50"}`}
              >
                {post.title} ({post.area}{post.distanceKm !== null && post.distanceKm !== undefined ? ` · ${post.distanceKm} km` : ""})
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4 rounded-3xl border border-kd-line bg-white p-5">
        <h3 className="text-lg font-bold">{selected ? "Selected Location" : `Area Map: ${userArea}`}</h3>
        {!selected ? (
          <div className="space-y-3">
            <p className="text-sm text-kd-mute">No active posts yet. Showing your selected area on Google Maps:</p>
            {origin && (
              <iframe
                title={`Google Map for ${origin.name}`}
                src={`https://maps.google.com/maps?q=${origin.lat},${origin.lng}&z=14&output=embed`}
                className="h-56 w-full rounded-2xl border border-kd-line"
                loading="lazy"
              />
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <span className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${CATEGORY_STYLE[selected.category]}`}>
              {selected.category}
            </span>
            <h4 className="font-bold">{selected.title}</h4>
            <p className="text-xs text-kd-mute">
              Area: {selected.area} · Pickup: {selected.pickupPlace || "Not specified"} · Destination: {selected.destinationPlace || "Not specified"}
            </p>
            {selected.distanceKm !== null && selected.distanceKm !== undefined && (
              <p className="text-sm font-semibold text-kd-green-deep">{selected.distanceKm} km from {userArea}</p>
            )}
            <iframe
              title={`Google Map for ${selected.title}`}
              src={`https://maps.google.com/maps?q=${selected.lat},${selected.lng}&z=15&output=embed`}
              className="h-44 w-full rounded-2xl border border-kd-line"
              loading="lazy"
            />
            <div className="flex flex-wrap gap-2">
              <a href={googleMapsLink(selected)} target="_blank" rel="noreferrer" className="rounded-full border border-kd-line px-3 py-1.5 text-xs font-semibold">
                Open in Google Maps
              </a>
              <a href={googleDirectionsLink(selected)} target="_blank" rel="noreferrer" className="rounded-full border border-kd-line px-3 py-1.5 text-xs font-semibold">
                Directions
              </a>
              <button type="button" onClick={() => onOpenPost(selected)} className="rounded-full bg-kd-green-deep px-4 py-1.5 text-xs font-semibold text-white">
                Open Post
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
