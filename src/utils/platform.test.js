import { afterEach, describe, expect, it } from "vitest";

import { isNativePlatform } from "./platform";

describe("isNativePlatform", () => {
  afterEach(() => {
    delete window.Capacitor;
  });

  it("returns false on the web", () => {
    expect(isNativePlatform()).toBe(false);
  });

  it("returns false when Capacitor has no platform helper", () => {
    window.Capacitor = {};
    expect(isNativePlatform()).toBe(false);
  });

  it("returns true inside a native Capacitor container", () => {
    window.Capacitor = { isNativePlatform: () => true };
    expect(isNativePlatform()).toBe(true);
  });
});
