"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { CommunityFeature, BuildingFeature, ListingFeature, LngLat } from "./MapCanvas";

// Lazy-load MapLibre (~260 KB) so detail pages stay light.
const MapCanvas = dynamic(() => import("./MapCanvas").then((m) => m.MapCanvas), { ssr: false, loading: () => <div className="absolute inset-0 grid place-items-center bg-mist text-[13px] text-ink-400">Loading map…</div> });

/** Embedded map for area / building / property pages. Clicking markers navigates. */
export function MiniMap({ community, buildings, listings, center, zoom, height = 420, selectedBuildingId }: { community?: CommunityFeature; buildings?: BuildingFeature[]; listings?: ListingFeature[]; center?: LngLat; zoom?: number; height?: number; selectedBuildingId?: string }) {
  const router = useRouter();
  const ring = community?.geometry.coordinates[0];
  const bounds: [LngLat, LngLat] | undefined = ring ? [[Math.min(...ring.map((p) => p[0])), Math.min(...ring.map((p) => p[1]))], [Math.max(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[1]))]] : undefined;
  const useCenter = !!center && zoom !== undefined && zoom >= 14;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line" style={{ height }}>
      <MapCanvas
        className="absolute inset-0"
        communities={community ? { type: "FeatureCollection", features: [community] } : undefined}
        selectedCommunityId={community?.id}
        buildings={buildings ? { type: "FeatureCollection", features: buildings } : undefined}
        listings={listings ? { type: "FeatureCollection", features: listings } : undefined}
        selectedBuildingId={selectedBuildingId}
        interactiveCommunities={false}
        initialCenter={center}
        initialZoom={zoom}
        fit={useCenter ? { center, zoom, key: center!.join(",") } : bounds ? { bounds, key: community!.id } : center ? { center, zoom: zoom ?? 15, key: center.join(",") } : null}
        onBuildingClick={(b) => router.push(`/dubai/buildings/${b.slug}`)}
        onListingClick={(id) => router.push(`/dubai/property/${id}`)}
      />
    </div>
  );
}
