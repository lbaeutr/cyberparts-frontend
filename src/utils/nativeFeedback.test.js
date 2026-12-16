import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { hapticSuccess, hapticTap } from "./nativeFeedback";

const mocks = vi.hoisted(() => ({
  impact: vi.fn(),
  notification: vi.fn(),
}));

vi.mock("@capacitor/haptics", () => ({
  Haptics: { impact: mocks.impact, notification: mocks.notification },
  ImpactStyle: { Light: "LIGHT" },
  NotificationType: { Success: "SUCCESS" },
}));

describe("nativeFeedback", () => {
  beforeEach(() => {
    delete window.Capacitor;
    vi.clearAllMocks();
    mocks.impact.mockResolvedValue(undefined);
    mocks.notification.mockResolvedValue(undefined);
  });

  afterEach(() => {
    delete window.Capacitor;
  });

  it("does nothing on the web", async () => {
    await expect(hapticTap()).resolves.toBe(false);
    await expect(hapticSuccess()).resolves.toBe(false);
    expect(mocks.impact).not.toHaveBeenCalled();
    expect(mocks.notification).not.toHaveBeenCalled();
  });

  it("triggers a light impact and success notification on native", async () => {
    window.Capacitor = { isNativePlatform: () => true };

    await expect(hapticTap()).resolves.toBe(true);
    await expect(hapticSuccess()).resolves.toBe(true);

    expect(mocks.impact).toHaveBeenCalledWith({ style: "LIGHT" });
    expect(mocks.notification).toHaveBeenCalledWith({ type: "SUCCESS" });
  });

  it("swallows plugin errors", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    mocks.impact.mockRejectedValue(new Error("no vibrator"));
    mocks.notification.mockRejectedValue(new Error("no vibrator"));

    await expect(hapticTap()).resolves.toBe(false);
    await expect(hapticSuccess()).resolves.toBe(false);
  });
});
