/// <reference types="google.maps" />
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Compass, ExternalLink, LocateFixed, MapPin, Navigation, Search } from 'lucide-react';
import { GununganDivider, JavaneseCorners } from './JavaneseOrnaments';
import { RoyalReveal } from './RoyalMotion';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const DEFAULT_VENUE_QUERY = 'Royal Ambarrukmo Yogyakarta';
const FALLBACK_VIEW_CENTER = { lat: -7.78278, lng: 110.40139 };

interface VenueInfo {
  id: string;
  name: string;
  address: string;
  location: google.maps.LatLngLiteral;
  googleMapsURI?: string;
}

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429') ||
    msg.includes('QuotaExceeded')
  );
}

function formatDuration(ms: number): string {
  const totalMinutes = Math.max(1, Math.round(ms / 60000));
  if (totalMinutes < 60) return `${totalMinutes} menit`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours} jam ${mins} menit` : `${hours} jam`;
}

function useAutocompleteSuggestions(inputString: string) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const trimmed = inputString.trim();

  useEffect(() => {
    if (!placesLib) return;
    if (trimmed.length < 2) {
      lastFetchedKeyRef.current = null;
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    if (lastFetchedKeyRef.current === trimmed) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = trimmed;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setIsLoading(true);
      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        includedRegionCodes: ['id'],
        language: 'id',
        sessionToken: sessionTokenRef.current,
      })
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res.suggestions || []);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setIsLoading(false);
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          console.error('Autocomplete request failed:', err);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed && lastFetchedKeyRef.current === trimmed) {
        lastFetchedKeyRef.current = null;
      }
    };
  }, [placesLib, trimmed]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setSuggestions([]);
  }, []);

  return { suggestions, isLoading, resetSession };
}

interface VenueMapContentProps {
  venueQuery: string;
  venue: VenueInfo | null;
  origin: google.maps.LatLngLiteral | null;
  travelMode: 'DRIVING' | 'WALKING';
  onVenueResolved: (v: VenueInfo) => void;
  onRouteComputed: (summary: RouteSummary | null, errorMsg: string | null) => void;
}

const VenueMapContent: React.FC<VenueMapContentProps> = ({
  venueQuery,
  venue,
  origin,
  travelMode,
  onVenueResolved,
  onRouteComputed,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  const lastVenueQueryRef = useRef<string | null>(null);
  const onVenueResolvedRef = useRef(onVenueResolved);
  const onRouteComputedRef = useRef(onRouteComputed);
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastRouteKeyRef = useRef<string | null>(null);
  const inFlightRouteRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);

  useEffect(() => {
    onVenueResolvedRef.current = onVenueResolved;
    onRouteComputedRef.current = onRouteComputed;
  });

  // Fetch authoritative venue data via Places API (New) when venueQuery changes
  useEffect(() => {
    const queryText = venueQuery.trim() || DEFAULT_VENUE_QUERY;
    if (!placesLib || lastVenueQueryRef.current === queryText) return;
    lastVenueQueryRef.current = queryText;

    let cancelled = false;
    placesLib.Place.searchByText({
      textQuery: queryText,
      fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
      language: 'id',
      region: 'id',
      maxResultCount: 1,
    })
      .then(({ places }) => {
        if (cancelled || !places || places.length === 0) return;
        const p = places[0];
        if (!p.location) return;
        const resolved: VenueInfo = {
          id: p.id || 'venue-primary',
          name: p.displayName || 'Lokasi Acara',
          address: p.formattedAddress || '',
          location: {
            lat: p.location.lat(),
            lng: p.location.lng(),
          },
          googleMapsURI: p.googleMapsURI || undefined,
        };
        onVenueResolvedRef.current(resolved);
        if (map) {
          map.panTo(resolved.location);
          map.setZoom(15);
        }
      })
      .catch((err: unknown) => {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Venue lookup error:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, map, venueQuery]);

  // Compute route when origin and venue are both available
  const originKey = origin ? `${origin.lat},${origin.lng}` : '';
  const destKey = venue ? `${venue.location.lat},${venue.location.lng}` : '';

  useEffect(() => {
    if (!originKey || !destKey || !origin || !venue) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastRouteKeyRef.current = null;
      onRouteComputedRef.current(null, null);
      return;
    }

    if (!routesLib || !map) return;

    const requestKey = `${originKey}->${destKey}:${travelMode}`;
    if (lastRouteKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reuseInFlight = inFlightRouteRef.current?.key === requestKey;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (reuseInFlight && inFlightRouteRef.current) {
      activePromise = inFlightRouteRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastRouteKeyRef.current = null;

      activePromise = routesLib.Route.computeRoutes({
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: venue.location.lat, lng: venue.location.lng },
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      inFlightRouteRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRouteRef.current?.key === requestKey) {
          inFlightRouteRef.current = null;
        }
        lastRouteKeyRef.current = requestKey;

        if (!routes || routes.length === 0) {
          onRouteComputedRef.current(null, 'Rute tidak ditemukan untuk titik asal ini.');
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#7A5323',
            strokeWeight: 5,
            strokeOpacity: 0.92,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        onRouteComputedRef.current(
          {
            distanceMeters: primaryRoute.distanceMeters ?? 0,
            durationMillis: primaryRoute.durationMillis ?? 0,
          },
          null
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRouteRef.current?.key === requestKey) {
          inFlightRouteRef.current = null;
        }
        lastRouteKeyRef.current = requestKey;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Route calculation error:', err);
        onRouteComputedRef.current(null, 'Tidak dapat menghitung rute saat ini.');
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey, travelMode, origin, venue]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  if (!venue) return null;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={venue.location}
        title={venue.name}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin background="#21150E" borderColor="#D4AF6A" glyphColor="#E2BF78" scale={1.15} />
      </AdvancedMarker>

      {origin && (
        <AdvancedMarker position={origin} title="Titik Berangkat Anda">
          <div className="w-4 h-4 rounded-full bg-[#B8893A] border-2 border-white shadow" />
        </AdvancedMarker>
      )}

      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-[#21150E]">
            <p className="font-semibold text-sm leading-snug">{venue.name}</p>
            {venue.address && (
              <p className="text-xs text-[#5A4434] mt-1 leading-relaxed">
                {venue.address}
              </p>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface RouteControlsProps {
  venue: VenueInfo | null;
  venueQuery: string;
  venueDisplayName: string;
  venueDisplayAddress: string;
  originLabel: string;
  travelMode: 'DRIVING' | 'WALKING';
  routeSummary: RouteSummary | null;
  routeError: string | null;
  onSelectOrigin: (loc: google.maps.LatLngLiteral | null, label: string) => void;
  onChangeTravelMode: (mode: 'DRIVING' | 'WALKING') => void;
}

const RouteControls: React.FC<RouteControlsProps> = ({
  venue,
  venueQuery,
  venueDisplayName,
  venueDisplayAddress,
  originLabel,
  travelMode,
  routeSummary,
  routeError,
  onSelectOrigin,
  onChangeTravelMode,
}) => {
  const placesLib = useMapsLibrary('places');
  const status = useApiLoadingStatus();
  const [queryText, setQueryText] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const { suggestions, isLoading, resetSession } = useAutocompleteSuggestions(queryText);

  const handleSelectSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!placesLib || !suggestion.placePrediction) return;
    const place = suggestion.placePrediction.toPlace();
    try {
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location'],
      });
      if (place.location) {
        onSelectOrigin(
          { lat: place.location.lat(), lng: place.location.lng() },
          place.displayName || place.formattedAddress || queryText
        );
        setQueryText('');
        resetSession();
        setGeoError(null);
      }
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setGeoError('Gagal memuat detail lokasi awal.');
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Browser tidak mendukung geolokasi.');
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        onSelectOrigin(
          { lat: pos.coords.latitude, lng: pos.coords.longitude },
          'Lokasi Anda Saat Ini'
        );
      },
      () => {
        setGeoLoading(false);
        setGeoError('Izin lokasi tidak aktif. Anda dapat mengetik lokasi awal di atas.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const externalDirectionsUrl = venue
    ? venue.googleMapsURI ||
      `https://www.google.com/maps/dir/?api=1&destination=${venue.location.lat},${venue.location.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venueQuery || DEFAULT_VENUE_QUERY)}`;

  const resolvedTitle = venueDisplayName.trim() || venue?.name || 'Memuat lokasi...';
  const resolvedAddress = venueDisplayAddress.trim() || venue?.address || '';

  return (
    <div className="relative bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm">
      <JavaneseCorners />

      <div className="space-y-5 pt-2">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#8A6024] mb-1.5">
            Papan Pahargyan · Lokasi Acara
          </p>
          <h3 className="font-serif text-2xl text-[#21150E] leading-snug">
            {resolvedTitle}
          </h3>
          {resolvedAddress && (
            <p className="text-sm text-[#5A4434] mt-1.5 leading-relaxed">
              {resolvedAddress}
            </p>
          )}
          {status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED ? (
            <p className="text-xs text-amber-800 mt-2">
              Peta interaktif sedang tidak tersedia. Gunakan tombol petunjuk arah di bawah.
            </p>
          ) : null}
        </div>

        <div className="border-t border-[#B8893A]/25 pt-5 space-y-3">
          <label
            htmlFor="origin-search-input"
            className="block text-xs font-medium text-[#21150E]"
          >
            Hitung Rute Menuju Lokasi
          </label>

          <div className="relative">
            <Search
              className="w-4 h-4 text-[#8A6024] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="origin-search-input"
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Cari stasiun, hotel, atau area berangkat..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm text-[#21150E] focus:outline-none focus:border-[#8A6024]"
            />
          </div>

          {isLoading && (
            <p className="text-xs text-[#5A4434]">Mencari rekomendasi lokasi...</p>
          )}

          {suggestions.length > 0 && (
            <ul className="border border-[#B8893A]/40 rounded-xl bg-white divide-y divide-[#B8893A]/20 max-h-44 overflow-y-auto">
              {suggestions.map((suggestion) => {
                const pred = suggestion.placePrediction;
                if (!pred) return null;
                return (
                  <li key={pred.placeId || pred.text.text}>
                    <button
                      type="button"
                      onClick={() => void handleSelectSuggestion(suggestion)}
                      className="w-full text-left px-3.5 py-2.5 min-h-[44px] text-xs text-[#21150E] hover:bg-[#F7F1E5] transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#8A6024] shrink-0" aria-hidden="true" />
                      <span className="truncate">{pred.text.text}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={geoLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] border border-[#B8893A]/40 bg-[#F7F1E5] hover:bg-[#EFE5D3] text-xs font-medium text-[#21150E] rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <LocateFixed className="w-3.5 h-3.5 text-[#8A6024]" aria-hidden="true" />
              <span>{geoLoading ? 'Mendeteksi...' : 'Gunakan Lokasi Saya'}</span>
            </button>

            <div className="inline-flex items-center p-1 bg-[#EFE5D3] rounded-lg">
              <button
                type="button"
                onClick={() => onChangeTravelMode('DRIVING')}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  travelMode === 'DRIVING'
                    ? 'bg-[#21150E] text-[#F7EBD5]'
                    : 'text-[#5A4434] hover:text-[#21150E]'
                }`}
              >
                Berkendara
              </button>
              <button
                type="button"
                onClick={() => onChangeTravelMode('WALKING')}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  travelMode === 'WALKING'
                    ? 'bg-[#21150E] text-[#F7EBD5]'
                    : 'text-[#5A4434] hover:text-[#21150E]'
                }`}
              >
                Jalan Kaki
              </button>
            </div>
          </div>

          {geoError && <p className="text-xs text-amber-900">{geoError}</p>}
          {routeError && <p className="text-xs text-amber-900">{routeError}</p>}

          {originLabel && routeSummary && (
            <div className="border border-[#B8893A]/35 bg-[#F7F1E5] rounded-xl p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#5A4434] truncate">Dari: {originLabel}</span>
                <button
                  type="button"
                  onClick={() => onSelectOrigin(null, '')}
                  className="text-xs text-[#8A6024] font-medium hover:underline shrink-0 cursor-pointer"
                >
                  Reset
                </button>
              </div>
              <div className="flex items-center gap-3 text-sm font-medium text-[#21150E] tabular-nums">
                <span>{(routeSummary.distanceMeters / 1000).toFixed(1)} km</span>
                <span aria-hidden="true">·</span>
                <span>Estimasi {formatDuration(routeSummary.durationMillis)}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <a
        href={externalDirectionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] bg-[#21150E] border border-[#B8893A]/60 text-[#F7EBD5] text-sm font-medium rounded-lg hover:bg-[#332116] transition-colors whitespace-nowrap"
      >
        <Navigation className="w-4 h-4 text-[#E2BF78]" aria-hidden="true" />
        <span>Buka Petunjuk Arah di Google Maps</span>
        <ExternalLink className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
      </a>
    </div>
  );
};

interface LocationMapSectionProps {
  venueQuery?: string;
  venueDisplayName?: string;
  venueDisplayAddress?: string;
}

export const LocationMapSection: React.FC<LocationMapSectionProps> = ({
  venueQuery = DEFAULT_VENUE_QUERY,
  venueDisplayName = '',
  venueDisplayAddress = '',
}) => {
  const [venue, setVenue] = useState<VenueInfo | null>(null);
  const [origin, setOrigin] = useState<google.maps.LatLngLiteral | null>(null);
  const [originLabel, setOriginLabel] = useState('');
  const [travelMode, setTravelMode] = useState<'DRIVING' | 'WALKING'>('DRIVING');
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const handleSelectOrigin = useCallback(
    (loc: google.maps.LatLngLiteral | null, label: string) => {
      setOrigin(loc);
      setOriginLabel(label);
    },
    []
  );

  const handleRouteComputed = useCallback(
    (summary: RouteSummary | null, errorMsg: string | null) => {
      setRouteSummary(summary);
      setRouteError(errorMsg);
    },
    []
  );

  return (
    <section
      id="lokasi"
      aria-labelledby="location-heading"
      className="py-16 sm:py-24 px-4 sm:px-6 bg-[#EFE5D3]/70 border-y border-[#B8893A]/35"
    >
      <div className="max-w-5xl mx-auto">
        <RoyalReveal>
          <GununganDivider className="mb-10" />
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.14em] text-[#8A6024] mb-2">
                Peta Lokasi Interaktif
              </p>
              <h2
                id="location-heading"
                className="font-serif text-3xl sm:text-5xl font-medium text-[#21150E]"
              >
                Menuju Kraton Pahargyan
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 text-xs text-[#5A4434]">
              <Compass className="w-4 h-4 text-[#8A6024]" aria-hidden="true" />
              <span>Cari titik berangkat untuk melihat rute langsung di peta</span>
            </div>
          </div>
        </RoyalReveal>

        {MAPS_API_KEY ? (
          <APIProvider
            apiKey={MAPS_API_KEY}
            language="id"
            region="ID"
            libraries={['places', 'routes', 'marker']}
          >
            <RoyalReveal delay={0.1} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#B8893A]/45 bg-[#E6DAC5] h-[360px] sm:h-[440px] lg:h-auto lg:min-h-[460px] shadow-sm">
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultCenter={FALLBACK_VIEW_CENTER}
                  defaultZoom={13}
                  gestureHandling="greedy"
                  mapTypeControl={false}
                  streetViewControl={false}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  style={{ width: '100%', height: '100%' }}
                >
                  <VenueMapContent
                    venueQuery={venueQuery}
                    venue={venue}
                    origin={origin}
                    travelMode={travelMode}
                    onVenueResolved={setVenue}
                    onRouteComputed={handleRouteComputed}
                  />
                </GoogleMap>
              </div>

              <div className="lg:col-span-5 flex flex-col">
                <RouteControls
                  venue={venue}
                  venueQuery={venueQuery}
                  venueDisplayName={venueDisplayName}
                  venueDisplayAddress={venueDisplayAddress}
                  originLabel={originLabel}
                  travelMode={travelMode}
                  routeSummary={routeSummary}
                  routeError={routeError}
                  onSelectOrigin={handleSelectOrigin}
                  onChangeTravelMode={setTravelMode}
                />
              </div>
            </RoyalReveal>
          </APIProvider>
        ) : (
          <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-8 text-center">
            <p className="font-serif text-2xl text-[#21150E] mb-2">
              {venueDisplayName || 'Lokasi Acara'}
            </p>
            {venueDisplayAddress && (
              <p className="text-sm text-[#5A4434] mb-5">{venueDisplayAddress}</p>
            )}
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venueQuery || DEFAULT_VENUE_QUERY)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#21150E] border border-[#B8893A]/60 text-[#F7EBD5] text-sm font-medium rounded-lg hover:bg-[#332116] transition-colors"
            >
              <Navigation className="w-4 h-4 text-[#E2BF78]" aria-hidden="true" />
              <span>Buka Google Maps</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
};
