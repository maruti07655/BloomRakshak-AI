import { useState, useCallback } from 'react';

export function useGeolocation() {
  const [coords, setCoords] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError('GEOLOCATION_UNSUPPORTED');
      return Promise.resolve(null);
    }
    setLoading(true);
    setError(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const result = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyMeters: Math.round(pos.coords.accuracy || 0),
          };
          setCoords(result);
          setLoading(false);
          resolve(result);
        },
        (err) => {
          setError(err.code === 1 ? 'PERMISSION_DENIED' : 'POSITION_UNAVAILABLE');
          setLoading(false);
          resolve(null);
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
      );
    });
  }, []);

  return { coords, loading, error, requestLocation };
}
