import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ThemeProvider, useTheme } from "../context/ThemeContext";
import NativePlatformBridge from "./NativePlatformBridge";

const mocks = vi.hoisted(() => ({
  setStyle: vi.fn(),
  setBackgroundColor: vi.fn(),
  hideSplash: vi.fn(),
  addListener: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@capacitor/status-bar", () => ({
  StatusBar: {
    setStyle: mocks.setStyle,
    setBackgroundColor: mocks.setBackgroundColor,
  },
  Style: { Dark: "DARK", Light: "LIGHT" },
}));

vi.mock("@capacitor/splash-screen", () => ({
  SplashScreen: { hide: mocks.hideSplash },
}));

vi.mock("@capacitor/keyboard", () => ({
  Keyboard: { addListener: mocks.addListener },
}));

function Probe() {
  const { toggle } = useTheme();
  return <button onClick={toggle}>cambiar tema</button>;
}

function renderBridge() {
  return render(
    <ThemeProvider>
      <NativePlatformBridge />
      <Probe />
    </ThemeProvider>
  );
}

describe("NativePlatformBridge", () => {
  beforeEach(() => {
    delete window.Capacitor;
    vi.clearAllMocks();
    mocks.setStyle.mockResolvedValue(undefined);
    mocks.setBackgroundColor.mockResolvedValue(undefined);
    mocks.hideSplash.mockResolvedValue(undefined);
    mocks.addListener.mockResolvedValue({ remove: mocks.remove });
  });

  afterEach(() => {
    delete window.Capacitor;
    document.documentElement.removeAttribute("data-keyboard-open");
    document.documentElement.style.removeProperty("--keyboard-height");
  });

  it("does not touch native plugins on the web", () => {
    renderBridge();

    expect(mocks.setStyle).not.toHaveBeenCalled();
    expect(mocks.setBackgroundColor).not.toHaveBeenCalled();
    expect(mocks.hideSplash).not.toHaveBeenCalled();
    expect(mocks.addListener).not.toHaveBeenCalled();
  });

  it("syncs the status bar with the theme and hides the splash on native", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    const user = userEvent.setup();
    renderBridge();

    await waitFor(() => {
      expect(mocks.setStyle).toHaveBeenCalledWith({ style: "DARK" });
      expect(mocks.setBackgroundColor).toHaveBeenCalledWith({ color: "#0a0e14" });
      expect(mocks.hideSplash).toHaveBeenCalled();
    });

    await user.click(screen.getByRole("button", { name: "cambiar tema" }));

    await waitFor(() => {
      expect(mocks.setStyle).toHaveBeenLastCalledWith({ style: "LIGHT" });
      expect(mocks.setBackgroundColor).toHaveBeenLastCalledWith({ color: "#eef3f8" });
    });
  });

  it("tracks the keyboard height and cleans up listeners", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    const listeners = {};
    mocks.addListener.mockImplementation((event, listener) => {
      listeners[event] = listener;
      return Promise.resolve({ remove: mocks.remove });
    });

    const { unmount } = renderBridge();
    await waitFor(() => expect(mocks.addListener).toHaveBeenCalledTimes(4));

    act(() => listeners.keyboardDidShow({ keyboardHeight: 280.4 }));

    expect(document.documentElement).toHaveAttribute("data-keyboard-open", "true");
    expect(document.documentElement.style.getPropertyValue("--keyboard-height")).toBe("280px");

    act(() => listeners.keyboardDidHide());

    expect(document.documentElement).not.toHaveAttribute("data-keyboard-open");
    expect(document.documentElement.style.getPropertyValue("--keyboard-height")).toBe("0px");

    unmount();
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledTimes(4));
  });
});
