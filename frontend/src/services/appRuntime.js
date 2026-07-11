import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { isNativeApp } from "./platform.js";

export const bootNativeRuntime = async () => {
  if (!isNativeApp()) return;

  try {
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: "#0f766e" });
    await SplashScreen.hide();
  } catch {
    // Native chrome configuration is best-effort; the web app should still boot.
  }
};
