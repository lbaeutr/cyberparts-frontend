import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function readPngSize(path) {
  const buffer = readFileSync(path);
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

describe("PWA", () => {
  it("links the manifest, icons and mobile viewport in index.html", () => {
    const html = readFileSync("index.html", "utf8");

    expect(html).toContain("viewport-fit=cover");
    expect(html).toContain('name="theme-color"');
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(html).toContain('rel="apple-touch-icon"');
    expect(html).toContain('name="apple-mobile-web-app-capable"');
  });

  it("declares an installable manifest with existing sized icons", () => {
    const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));

    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.theme_color).toBe("#0a0e14");
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(
      expect.arrayContaining(["192x192", "512x512"])
    );
    expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);

    for (const icon of manifest.icons) {
      const path = `public${icon.src}`;
      expect(existsSync(path)).toBe(true);
      const [width, height] = icon.sizes.split("x").map(Number);
      expect(readPngSize(path)).toEqual({ width, height });
    }
    expect(readPngSize("public/apple-touch-icon.png")).toEqual({ width: 180, height: 180 });
  });

  it("ships a service worker with navigation fallback and asset caching", () => {
    const sw = readFileSync("public/sw.js", "utf8");

    expect(sw).toContain('request.mode === "navigate"');
    expect(sw).toContain('url.pathname.startsWith("/assets/")');
    expect(sw).toContain('url.pathname.startsWith("/api")');
  });
});
