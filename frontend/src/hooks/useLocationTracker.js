import { useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { captureLocation } from "../services/location.js";
import { getNetworkStatus } from "../services/network.js";
import { enqueueJsonRequest } from "../services/offlineQueue.js";

const intervalSeconds = Number(import.meta.env.VITE_LOCATION_POLL_SECONDS || 30);

export const useLocationTracker = (activeTrip) => {
  const [lastPing, setLastPing] = useState(null);
  const [trackingError, setTrackingError] = useState("");
  const timerRef = useRef(null);

  useEffect(() => {
    if (!activeTrip?._id) return undefined;

    const sendPing = async () => {
      try {
        const captured = await captureLocation();
        const payload = {
          tripId: activeTrip._id,
          ...captured,
          timestamp: new Date().toISOString()
        };
        const status = await getNetworkStatus();

        if (status.connected) await api.post("/locations", payload);
        else await enqueueJsonRequest({ method: "post", url: "/locations", data: payload });

        setLastPing(payload);
        setTrackingError("");
      } catch (error) {
        setTrackingError(error.message || "Location ping failed");
      }
    };

    sendPing();
    timerRef.current = window.setInterval(sendPing, intervalSeconds * 1000);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [activeTrip?._id]);

  return { lastPing, trackingError };
};
