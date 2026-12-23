import { useCallback, useEffect, useRef, useState } from 'react';
import { geolocationService, GeolocationError } from '@/services';
import type { Coordinates, Route } from '@/types';

// routing.ts doesn't export haversineMeters; provide local copy
function hav(a: [number, number], b: [number, number]): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const [lon1, lat1] = a;
  const [lon2, lat2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export interface NavigationState {
  isNavigating: boolean;
  position: Coordinates | null;
  heading: number;
  accuracy: number | null;
  speed: number | null;
  error: string | null;
  offRoute: boolean;
  progressIndex: number;
  remainingMeters: number;
  followCamera: boolean;
  setFollowCamera: (v: boolean) => void;
  start: () => Promise<void>;
  stop: () => void;
}

const OFF_ROUTE_THRESHOLD = 60; // meters
const GLITCH_DISTANCE = 150; // meters in <1s
const SMOOTHING = 0.35;

function smoothAngle(prev: number, next: number, factor: number): number {
  // handle 0/360 wrap
  let diff = next - prev;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  let result = prev + diff * factor;
  if (result < 0) result += 360;
  if (result >= 360) result -= 360;
  return result;
}

function bearing(a: Coordinates, b: Coordinates): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function useNavigation(route: Route | null): NavigationState {
  const [isNavigating, setIsNavigating] = useState(false);
  const [position, setPosition] = useState<Coordinates | null>(null);
  const [heading, setHeading] = useState(0);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [speed, setSpeed] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offRoute, setOffRoute] = useState(false);
  const [progressIndex, setProgressIndex] = useState(0);
  const [remainingMeters, setRemainingMeters] = useState(0);
  const [followCamera, setFollowCamera] = useState(true);

  const watchCleanup = useRef<(() => void) | null>(null);
  const lastPos = useRef<Coordinates | null>(null);
  const lastTime = useRef<number>(0);
  const lastHeading = useRef<number>(0);
  const rafId = useRef<number | null>(null);
  const targetPos = useRef<Coordinates | null>(null);
  const animating = useRef(false);

  const stop = useCallback(() => {
    if (watchCleanup.current) {
      watchCleanup.current();
      watchCleanup.current = null;
    }
    if (rafId.current !== null) {
      cancelAnimationFrame(rafId.current);
      rafId.current = null;
    }
    animating.current = false;
    setIsNavigating(false);
  }, []);

  const processPosition = useCallback(
    (coords: Coordinates) => {
      const now = coords.timestamp ?? Date.now();
      const prev = lastPos.current;

      // glitch rejection
      if (prev && now - (prev.timestamp ?? lastTime.current) < 1000) {
        const d = hav([prev.longitude, prev.latitude], [coords.longitude, coords.latitude]);
        if (d > GLITCH_DISTANCE) return;
      }

      // smoothing position
      let smoothed: Coordinates;
      if (!prev) {
        smoothed = coords;
      } else {
        smoothed = {
          latitude: prev.latitude + (coords.latitude - prev.latitude) * SMOOTHING,
          longitude: prev.longitude + (coords.longitude - prev.longitude) * SMOOTHING,
          accuracy: coords.accuracy,
          speed: coords.speed,
          heading: coords.heading,
          timestamp: now,
        };
      }

      // heading
      let newHeading = lastHeading.current;
      if (coords.heading != null && Number.isFinite(coords.heading)) {
        newHeading = smoothAngle(lastHeading.current, coords.heading, 0.4);
      } else if (prev) {
        const d = hav([prev.longitude, prev.latitude], [coords.longitude, coords.latitude]);
        if (d > 3) {
          const b = bearing(prev, coords);
          newHeading = smoothAngle(lastHeading.current, b, 0.3);
        }
      }
      lastHeading.current = newHeading;

      lastPos.current = smoothed;
      lastTime.current = now;
      targetPos.current = smoothed;

      setPosition(smoothed);
      setHeading(newHeading);
      setAccuracy(coords.accuracy ?? null);
      setSpeed(coords.speed ?? null);

      // progress + off-route
      if (route && route.coordinates.length > 1) {
        const rpts = route.coordinates; // [lon,lat]
        let minDist = Infinity;
        let minIdx = 0;
        for (let i = 0; i < rpts.length; i++) {
          const [lon, lat] = rpts[i];
          const d = hav([smoothed.longitude, smoothed.latitude], [lon, lat]);
          if (d < minDist) {
            minDist = d;
            minIdx = i;
          }
        }
        const isOff = minDist > OFF_ROUTE_THRESHOLD;
        setOffRoute(isOff);
        // only advance progress when on route
        if (!isOff) {
          setProgressIndex(minIdx);
          let rem = 0;
          for (let i = minIdx; i < rpts.length - 1; i++) {
            rem += hav(rpts[i], rpts[i + 1]);
          }
          setRemainingMeters(Math.round(rem));
        }
      }
    },
    [route]
  );

  const start = useCallback(async () => {
    setError(null);
    try {
      const perm = await geolocationService.requestPermission();
      if (!perm.granted) throw new GeolocationError('permission-denied');
      const pos = await geolocationService.getCurrentPosition();
      processPosition(pos);
      setIsNavigating(true);
      const cleanup = geolocationService.watchPosition((c) => processPosition(c));
      watchCleanup.current = cleanup;
    } catch (e) {
      setError(e instanceof GeolocationError ? e.code : 'unknown');
    }
  }, [processPosition]);

  useEffect(() => {
    return () => {
      if (watchCleanup.current) watchCleanup.current();
      if (rafId.current !== null) cancelAnimationFrame(rafId.current);
    };
  }, []);

  return {
    isNavigating,
    position,
    heading,
    accuracy,
    speed,
    error,
    offRoute,
    progressIndex,
    remainingMeters,
    followCamera,
    setFollowCamera,
    start,
    stop,
  };
}