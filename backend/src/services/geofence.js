import { haversineDistanceMeters } from "./distance.js";

export const buildGeofenceStatus = (visitLocation, distributorLocation, radiusMeters = 100) => {
  if (!visitLocation?.lat || !visitLocation?.lng || !distributorLocation?.lat || !distributorLocation?.lng) {
    return {
      withinRadius: null,
      distanceMeters: null,
      radiusMeters
    };
  }

  const distanceMeters = Math.round(haversineDistanceMeters(visitLocation, distributorLocation));

  return {
    withinRadius: distanceMeters <= radiusMeters,
    distanceMeters,
    radiusMeters
  };
};
