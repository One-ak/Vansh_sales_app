const toRadians = (value) => (value * Math.PI) / 180;

export const haversineDistanceMeters = (start, end) => {
  if (!start?.lat || !start?.lng || !end?.lat || !end?.lng) return 0;

  const earthRadiusMeters = 6371000;
  const dLat = toRadians(end.lat - start.lat);
  const dLng = toRadians(end.lng - start.lng);
  const lat1 = toRadians(start.lat);
  const lat2 = toRadians(end.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusMeters * c;
};

export const calculateRouteDistanceKm = (points = []) => {
  if (!Array.isArray(points) || points.length < 2) return 0;

  const meters = points.reduce((total, point, index) => {
    if (index === 0) return total;
    return total + haversineDistanceMeters(points[index - 1], point);
  }, 0);

  return Number((meters / 1000).toFixed(2));
};

export const odometerDistanceKm = (startMeter, endMeter) => {
  const start = Number(startMeter);
  const end = Number(endMeter);

  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 0;
  return Number((end - start).toFixed(2));
};
