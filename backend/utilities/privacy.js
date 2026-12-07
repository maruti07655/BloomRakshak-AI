export function roundPublicCoordinate(value, decimals = 2) {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function redactEmail(email) {
  if (typeof email !== 'string' || !email.includes('@')) return '***';
  const [user, domain] = email.split('@');
  const visible = user.slice(0, 2);
  return `${visible}***@${domain}`;
}

export function sanitizePublicLocation({ lat, lng, locationName, exactConsent = false }) {
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return {
      lat: null,
      lng: null,
      locationName: locationName || 'Approximate district',
      precisionLevel: 'district_only',
    };
  }
  if (exactConsent) {
    return {
      lat: roundPublicCoordinate(lat, 4),
      lng: roundPublicCoordinate(lng, 4),
      locationName: locationName || 'Consented farm location',
      precisionLevel: 'farm_consented',
    };
  }
  return {
    lat: roundPublicCoordinate(lat, 2),
    lng: roundPublicCoordinate(lng, 2),
    locationName: locationName || 'Regional grid (~1.1 km)',
    precisionLevel: 'aggregated_grid',
  };
}
