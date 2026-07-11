import { Network } from "@capacitor/network";
import { isNativeApp } from "./platform.js";

export const getNetworkStatus = async () => {
  if (isNativeApp()) {
    const status = await Network.getStatus();
    return { connected: status.connected, connectionType: status.connectionType };
  }

  return {
    connected: typeof navigator === "undefined" ? true : navigator.onLine,
    connectionType: "web"
  };
};

export const addNetworkListener = async (callback) => {
  if (isNativeApp()) {
    const handle = await Network.addListener("networkStatusChange", (status) => {
      callback({ connected: status.connected, connectionType: status.connectionType });
    });
    return () => handle.remove();
  }

  const update = () => callback({ connected: navigator.onLine, connectionType: "web" });
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  return () => {
    window.removeEventListener("online", update);
    window.removeEventListener("offline", update);
  };
};
