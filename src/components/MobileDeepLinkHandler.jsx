import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";

import { isNativePlatform } from "../utils/platform";

const OAUTH_DEEP_LINK_PREFIX = "cyberparts://oauth/callback";

export function oauthParamsFromDeepLink(url) {
  if (!url || !url.startsWith(OAUTH_DEEP_LINK_PREFIX)) return null;
  const [, query = ""] = url.split("?", 2);
  return new URLSearchParams(query);
}

export default function MobileDeepLinkHandler() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isNativePlatform()) return undefined;

    let active = true;

    const handleUrl = async (url) => {
      const params = oauthParamsFromDeepLink(url);
      if (!params) return;
      await Browser.close().catch(() => undefined);
      if (active) navigate(`/oauth/callback?${params.toString()}`, { replace: true });
    };

    const listenerPromise = App.addListener("appUrlOpen", ({ url }) => {
      handleUrl(url);
    });

    App.getLaunchUrl()
      .then((result) => (result?.url ? handleUrl(result.url) : undefined))
      .catch(() => undefined);

    return () => {
      active = false;
      Promise.resolve(listenerPromise)
        .then((listener) => listener.remove())
        .catch(() => undefined);
    };
  }, [navigate]);

  return null;
}
