import { Geolocation } from "@capacitor/geolocation";
import { isNativeApp } from "./platform.js";

const normalizePosition = (position) => ({
  lat: position.coords.latitude,
  lng: position.coords.longitude,
  accuracy: position.coords.accuracy,
  speed: position.coords.speed,
  heading: position.coords.heading,
  capturedAt: new Date().toISOString()
});

const browserPosition = (options) =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported on this device"));
      return;
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });

export const captureLocation = async () => {
  const options = {
    enableHighAccuracy: true,
    timeout: 15000,
    maximumAge: 10000
  };

  const position = isNativeApp()
    ? await Geolocation.getCurrentPosition(options)
    : await browserPosition(options);

  return normalizePosition(position);
};
