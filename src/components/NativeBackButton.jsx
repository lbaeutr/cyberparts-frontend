import { useEffect } from "react";
import { App } from "@capacitor/app";
import { useLocation, useNavigate } from "react-router-dom";

import { isNativePlatform } from "../utils/platform";

export default function NativeBackButton({ sidebarOpen = false, onCloseSidebar }) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isNativePlatform()) return undefined;

    let active = true;
    const listener = App.addListener("backButton", () => {
      if (!active) return;
      if (sidebarOpen && onCloseSidebar) {
        onCloseSidebar();
        return;
      }
      const idx = Number(window.history?.state?.idx);
      if (Number.isFinite(idx) && idx > 0) {
        navigate(-1);
        return;
      }
      if (location.pathname !== "/") {
        navigate("/", { replace: true });
        return;
      }
      Promise.resolve(App.minimizeApp?.()).catch(() => undefined);
    });

    return () => {
      active = false;
      Promise.resolve(listener)
        .then((handle) => handle.remove())
        .catch(() => undefined);
    };
  }, [location.pathname, navigate, onCloseSidebar, sidebarOpen]);

  return null;
}
