import { useCallback, useState } from "react";
import { captureLocation } from "../services/location.js";

export const useGeolocation = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const capture = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      return await captureLocation();
    } catch (geoError) {
      const message = geoError.message || "Location capture failed";
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  return { capture, loading, error };
};
