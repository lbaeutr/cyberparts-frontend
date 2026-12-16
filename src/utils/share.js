import { Share } from "@capacitor/share";

import { isNativePlatform } from "./platform";

export function productShareUrl(product) {
  const base = (import.meta.env.VITE_PUBLIC_WEB_URL || window.location.origin).replace(/\/+$/, "");
  return `${base}/producto/${encodeURIComponent(product.id)}`;
}

function isCancelled(error) {
  return error?.name === "AbortError" || /cancel/i.test(String(error?.message ?? ""));
}

export async function shareProduct(product) {
  const url = productShareUrl(product);
  const title = product.name;
  const text = `${product.name} — CyberParts`;

  if (isNativePlatform()) {
    try {
      await Share.share({ title, text, url, dialogTitle: "Compartir producto" });
      return "shared";
    } catch (error) {
      if (isCancelled(error)) return "cancelled";
      throw error;
    }
  }

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch (error) {
      if (isCancelled(error)) return "cancelled";
      throw error;
    }
  }

  if (typeof navigator !== "undefined" && typeof navigator.clipboard?.writeText === "function") {
    await navigator.clipboard.writeText(url);
    return "copied";
  }

  return "unavailable";
}
