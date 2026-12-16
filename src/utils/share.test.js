import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { productShareUrl, shareProduct } from "./share";

const mocks = vi.hoisted(() => ({ share: vi.fn() }));

vi.mock("@capacitor/share", () => ({
  Share: { share: mocks.share },
}));

const product = { id: 7, name: "Servomotor X1" };

function setNavigatorProperty(name, value) {
  Object.defineProperty(navigator, name, { configurable: true, value });
}

describe("shareProduct", () => {
  beforeEach(() => {
    delete window.Capacitor;
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    window.history.replaceState({}, "", "/");
    setNavigatorProperty("share", undefined);
    setNavigatorProperty("clipboard", undefined);
    mocks.share.mockResolvedValue({});
  });

  afterEach(() => {
    delete window.Capacitor;
    vi.unstubAllEnvs();
    setNavigatorProperty("share", undefined);
    setNavigatorProperty("clipboard", undefined);
  });

  it("builds the public product url", () => {
    vi.stubEnv("VITE_PUBLIC_WEB_URL", "https://web.example/");
    expect(productShareUrl(product)).toBe("https://web.example/producto/7");

    vi.stubEnv("VITE_PUBLIC_WEB_URL", "");
    expect(productShareUrl(product)).toContain("/producto/7");
  });

  it("uses the native share sheet", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    vi.stubEnv("VITE_PUBLIC_WEB_URL", "https://web.example");

    await expect(shareProduct(product)).resolves.toBe("shared");
    expect(mocks.share).toHaveBeenCalledWith({
      title: "Servomotor X1",
      text: "Servomotor X1 — CyberParts",
      url: "https://web.example/producto/7",
      dialogTitle: "Compartir producto",
    });
  });

  it("treats native cancellation as cancelled", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    mocks.share.mockRejectedValue(new Error("Share canceled"));

    await expect(shareProduct(product)).resolves.toBe("cancelled");
  });

  it("propagates unexpected native errors", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    mocks.share.mockRejectedValue(new Error("boom"));

    await expect(shareProduct(product)).rejects.toThrow("boom");
  });

  it("uses the Web Share API when available", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    setNavigatorProperty("share", share);

    await expect(shareProduct(product)).resolves.toBe("shared");
    expect(share).toHaveBeenCalledWith({
      title: "Servomotor X1",
      text: "Servomotor X1 — CyberParts",
      url: productShareUrl(product),
    });
  });

  it("handles Web Share cancellation", async () => {
    const error = new Error("cancelled");
    error.name = "AbortError";
    setNavigatorProperty("share", vi.fn().mockRejectedValue(error));

    await expect(shareProduct(product)).resolves.toBe("cancelled");
  });

  it("falls back to the clipboard", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setNavigatorProperty("clipboard", { writeText });

    await expect(shareProduct(product)).resolves.toBe("copied");
    expect(writeText).toHaveBeenCalledWith(productShareUrl(product));
  });

  it("returns unavailable when no sharing mechanism exists", async () => {
    await expect(shareProduct(product)).resolves.toBe("unavailable");
  });
});
