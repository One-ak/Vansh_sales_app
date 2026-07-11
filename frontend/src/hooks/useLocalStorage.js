import { useEffect, useState } from "react";
import { getStoredJson, setStoredJson } from "../services/storage.js";

export const useLocalStorage = (key, initialValue) => {
  const [value, setValue] = useState(initialValue);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;

    getStoredJson(key, initialValue).then((stored) => {
      if (!active) return;
      setValue(stored);
      setHydrated(true);
    });

    return () => {
      active = false;
    };
  }, [key]);

  useEffect(() => {
    if (!hydrated) return;
    setStoredJson(key, value);
  }, [hydrated, key, value]);

  return [value, setValue];
};
