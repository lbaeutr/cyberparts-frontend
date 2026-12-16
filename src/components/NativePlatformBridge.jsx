import { useEffect } from "react";
import { Keyboard } from "@capacitor/keyboard";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";

import { THEME_COLORS, useTheme } from "../context/ThemeContext";
import { isNativePlatform } from "../utils/platform";

const SHOW_EVENTS = ["keyboardWillShow", "keyboardDidShow"];
const HIDE_EVENTS = ["keyboardWillHide", "keyboardDidHide"];

export default function NativePlatformBridge() {
  const { theme } = useTheme();

  useEffect(() => {
    if (!isNativePlatform()) return;
    const color = THEME_COLORS[theme] ?? THEME_COLORS.dark;
    const style = theme === "light" ? Style.Light : Style.Dark;
    Promise.allSettled([StatusBar.setStyle({ style }), StatusBar.setBackgroundColor({ color })]);
  }, [theme]);

  useEffect(() => {
    if (!isNativePlatform()) return undefined;

    SplashScreen.hide().catch(() => undefined);

    const root = document.documentElement;
    const showKeyboard = (info) => {
      root.dataset.keyboardOpen = "true";
      root.style.setProperty(
        "--keyboard-height",
        `${Math.max(0, Math.round(Number(info?.keyboardHeight) || 0))}px`
      );
      const active = document.activeElement;
      if (active instanceof HTMLElement && typeof active.scrollIntoView === "function") {
        setTimeout(() => active.scrollIntoView({ block: "center" }), 50);
      }
    };
    const hideKeyboard = () => {
      delete root.dataset.keyboardOpen;
      root.style.setProperty("--keyboard-height", "0px");
    };

    const listeners = [
      ...SHOW_EVENTS.map((event) => Keyboard.addListener(event, showKeyboard)),
      ...HIDE_EVENTS.map((event) => Keyboard.addListener(event, hideKeyboard)),
    ];

    return () => {
      delete root.dataset.keyboardOpen;
      root.style.removeProperty("--keyboard-height");
      listeners.forEach((promise) => {
        Promise.resolve(promise)
          .then((listener) => listener.remove())
          .catch(() => undefined);
      });
    };
  }, []);

  return null;
}
