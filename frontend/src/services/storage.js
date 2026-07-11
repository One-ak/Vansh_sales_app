import { Preferences } from "@capacitor/preferences";
import { isNativeApp } from "./platform.js";

const canUseLocalStorage = () => typeof window !== "undefined" && window.localStorage;

export const getStoredValue = async (key) => {
  if (isNativeApp()) {
    const { value } = await Preferences.get({ key });
    return value;
  }

  return canUseLocalStorage() ? window.localStorage.getItem(key) : null;
};

export const setStoredValue = async (key, value) => {
  if (isNativeApp()) {
    await Preferences.set({ key, value });
    return;
  }

  if (canUseLocalStorage()) window.localStorage.setItem(key, value);
};

export const removeStoredValue = async (key) => {
  if (isNativeApp()) {
    await Preferences.remove({ key });
    return;
  }

  if (canUseLocalStorage()) window.localStorage.removeItem(key);
};

export const getStoredJson = async (key, fallback) => {
  const raw = await getStoredValue(key);
  if (!raw) return fallback;

  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

export const setStoredJson = (key, value) => setStoredValue(key, JSON.stringify(value));
