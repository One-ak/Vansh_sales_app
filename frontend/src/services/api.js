import axios from "axios";
import { API_URL } from "./apiConfig.js";
import { getStoredJson, getStoredValue, removeStoredValue, setStoredJson, setStoredValue } from "./storage.js";

const TOKEN_KEY = "sales_tracking_token";
const USER_KEY = "sales_tracking_user";

export const api = axios.create({
  baseURL: API_URL,
  timeout: 30000
});

api.interceptors.request.use(async (config) => {
  const token = await getStoredValue(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || "Request failed";
    return Promise.reject(new Error(message));
  }
);

export const getStoredToken = () => getStoredValue(TOKEN_KEY);

export const setStoredSession = async ({ token, user }) => {
  await setStoredValue(TOKEN_KEY, token);
  await setStoredJson(USER_KEY, user);
};

export const clearStoredSession = async () => {
  await removeStoredValue(TOKEN_KEY);
  await removeStoredValue(USER_KEY);
};

export const getStoredUser = () => getStoredJson(USER_KEY, null);
