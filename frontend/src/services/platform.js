import { Capacitor } from "@capacitor/core";

export const isNativeApp = () => Capacitor.isNativePlatform();

export const isAndroidApp = () => Capacitor.getPlatform() === "android";

export const appName = import.meta.env.VITE_APP_NAME || "Vansh Sales";

export const platformLabel = isNativeApp() ? Capacitor.getPlatform() : "web";
