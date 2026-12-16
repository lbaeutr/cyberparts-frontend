import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useSearchParams } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import MobileDeepLinkHandler, { oauthParamsFromDeepLink } from "./MobileDeepLinkHandler";

const mocks = vi.hoisted(() => ({
  addListener: vi.fn(),
  getLaunchUrl: vi.fn(),
  remove: vi.fn(),
  closeBrowser: vi.fn(),
}));

vi.mock("@capacitor/app", () => ({
  App: { addListener: mocks.addListener, getLaunchUrl: mocks.getLaunchUrl },
}));

vi.mock("@capacitor/browser", () => ({
  Browser: { close: mocks.closeBrowser },
}));

function CallbackProbe() {
  const [searchParams] = useSearchParams();
  return (
    <div>{`callback:${searchParams.get("code") ?? "null"}:${
      searchParams.get("error") ?? "null"
    }`}</div>
  );
}

function renderHandler() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <MobileDeepLinkHandler />
      <Routes>
        <Route path="/" element={<div>inicio</div>} />
        <Route path="/oauth/callback" element={<CallbackProbe />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("oauthParamsFromDeepLink", () => {
  it("parses only the app OAuth callback deep link", () => {
    expect(oauthParamsFromDeepLink("cyberparts://oauth/callback?code=abc").get("code")).toBe("abc");
    expect(oauthParamsFromDeepLink("cyberparts://oauth/callback")).toBeInstanceOf(URLSearchParams);
    expect(oauthParamsFromDeepLink("https://example.com/oauth/callback?code=abc")).toBeNull();
    expect(oauthParamsFromDeepLink("")).toBeNull();
    expect(oauthParamsFromDeepLink(undefined)).toBeNull();
  });
});

describe("MobileDeepLinkHandler", () => {
  beforeEach(() => {
    delete window.Capacitor;
    mocks.addListener.mockReset();
    mocks.getLaunchUrl.mockReset().mockResolvedValue(undefined);
    mocks.remove.mockReset();
    mocks.closeBrowser.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    delete window.Capacitor;
  });

  it("does nothing on the web", () => {
    renderHandler();

    expect(screen.getByText("inicio")).toBeInTheDocument();
    expect(mocks.addListener).not.toHaveBeenCalled();
    expect(mocks.getLaunchUrl).not.toHaveBeenCalled();
  });

  it("navigates to the OAuth callback when the app receives a deep link", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    let urlListener;
    mocks.addListener.mockImplementation((_event, listener) => {
      urlListener = listener;
      return Promise.resolve({ remove: mocks.remove });
    });
    const { unmount } = renderHandler();

    await act(async () => {
      urlListener({ url: "cyberparts://oauth/callback?code=one-time-code" });
    });

    expect(await screen.findByText("callback:one-time-code:null")).toBeInTheDocument();
    expect(mocks.closeBrowser).toHaveBeenCalled();

    unmount();
    await waitFor(() => expect(mocks.remove).toHaveBeenCalled());
  });

  it("handles the launch URL when the app is opened from a cold start", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    mocks.addListener.mockResolvedValue({ remove: mocks.remove });
    mocks.getLaunchUrl.mockResolvedValue({
      url: "cyberparts://oauth/callback?error=access_denied",
    });
    renderHandler();

    expect(await screen.findByText("callback:null:access_denied")).toBeInTheDocument();
    expect(mocks.closeBrowser).toHaveBeenCalled();
  });

  it("ignores deep links that are not OAuth callbacks", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    let urlListener;
    mocks.addListener.mockImplementation((_event, listener) => {
      urlListener = listener;
      return Promise.resolve({ remove: mocks.remove });
    });
    renderHandler();

    await act(async () => {
      await urlListener({ url: "cyberparts://otra/ruta" });
    });

    expect(screen.getByText("inicio")).toBeInTheDocument();
    expect(mocks.closeBrowser).not.toHaveBeenCalled();
  });
});
