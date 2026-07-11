import { useEffect, useState } from "react";
import { addNetworkListener, getNetworkStatus } from "../services/network.js";

export const useOnlineStatus = () => {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    let cleanup;
    let active = true;

    getNetworkStatus().then((status) => {
      if (active) setIsOnline(status.connected);
    });

    addNetworkListener((status) => setIsOnline(status.connected)).then((remove) => {
      cleanup = remove;
    });

    return () => {
      active = false;
      if (cleanup) cleanup();
    };
  }, []);

  return isOnline;
};
