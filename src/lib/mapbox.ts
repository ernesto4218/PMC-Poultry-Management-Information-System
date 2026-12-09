// src/lib/mapbox.ts
import { PUBLIC_MAPBOX_TOKEN } from '$app/env/public';

/**
 * Reverse geocode coordinates into a readable address using the Mapbox Geocoding v6 API.
 * Returns null when Mapbox has no result for that point.
 */
export async function reverseGeocode(
	latitude: number,
	longitude: number,
	signal?: AbortSignal
): Promise<string | null> {
	const url = new URL('https://api.mapbox.com/search/geocode/v6/reverse');
	url.searchParams.set('longitude', String(longitude));
	url.searchParams.set('latitude', String(latitude));
	url.searchParams.set('access_token', PUBLIC_MAPBOX_TOKEN);

	const res = await fetch(url, { signal });
	if (!res.ok) throw new Error(`Mapbox geocoding failed (${res.status})`);

	const data = await res.json();
	const props = data?.features?.[0]?.properties;
	return props?.full_address ?? props?.place_formatted ?? props?.name ?? null;
}
