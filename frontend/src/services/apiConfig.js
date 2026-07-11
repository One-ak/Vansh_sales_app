import { isNativeApp } from "./platform.js";

export const API_URL =
  import.meta.env.VITE_API_URL ||
  (isNativeApp() ? "http://10.0.2.2:5001/api" : "http://localhost:5001/api");
