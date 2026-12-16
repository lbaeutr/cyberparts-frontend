import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import NativeBackButton from "./NativeBackButton";

const mocks = vi.hoisted(() => ({
  addListener: vi.fn(),
  minimizeApp: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@capacitor/app", () => ({
  App: { addListener: mocks.addListener, minimizeApp: mocks.minimizeApp },
}));

function renderBack({
  entries = ["/producto/1"],
  index = entries.length - 1,
  sidebarOpen = false,
  onCloseSidebar,
} = {}) {
  return render(
    <MemoryRouter initialEntries={entries} initialIndex={index}>
      <NativeBackButton sidebarOpen={sidebarOpen} onCloseSidebar={onCloseSidebar} />
      <Routes>
        <Route path="/" element={<div>inicio</div>} />
        <Route path="/producto/1" element={<div>producto</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("NativeBackButton", () => {
  beforeEach(() => {
    delete window.Capacitor;
    window.history.replaceState({}, "", "/");
    vi.clearAllMocks();
    mocks.addListener.mockResolvedValue({ remove: mocks.remove });
    mocks.minimizeApp.mockResolvedValue(undefined);
  });

  afterEach(() => {
    delete window.Capacitor;
    window.history.replaceState({}, "", "/");
  });

  it("does nothing on the web", () => {
    renderBack();

    expect(mocks.addListener).not.toHaveBeenCalled();
  });

  it("closes the sidebar before navigating back", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    let listener;
    mocks.addListener.mockImplementation((_event, callback) => {
      listener = callback;
      return Promise.resolve({ remove: mocks.remove });
    });
    const onCloseSidebar = vi.fn();
    renderBack({ sidebarOpen: true, onCloseSidebar });
    await waitFor(() => expect(listener).toBeTypeOf("function"));
    window.history.replaceState({ idx: 1 }, "");

    act(() => listener());

    expect(onCloseSidebar).toHaveBeenCalled();
    expect(screen.getByText("producto")).toBeInTheDocument();
  });

  it("navigates to the previous screen when there is history", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    let listener;
    mocks.addListener.mockImplementation((_event, callback) => {
      listener = callback;
      return Promise.resolve({ remove: mocks.remove });
    });
    renderBack({ entries: ["/", "/producto/1"], index: 1 });
    window.history.replaceState({ idx: 1 }, "");

    act(() => listener());

    expect(await screen.findByText("inicio")).toBeInTheDocument();
    expect(mocks.minimizeApp).not.toHaveBeenCalled();
  });

  it("returns to the catalog from a direct deep route", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    let listener;
    mocks.addListener.mockImplementation((_event, callback) => {
      listener = callback;
      return Promise.resolve({ remove: mocks.remove });
    });
    renderBack();

    act(() => listener());

    expect(await screen.findByText("inicio")).toBeInTheDocument();
  });

  it("minimizes the app when back is pressed at the root", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    let listener;
    mocks.addListener.mockImplementation((_event, callback) => {
      listener = callback;
      return Promise.resolve({ remove: mocks.remove });
    });
    renderBack({ entries: ["/"] });

    act(() => listener());

    expect(mocks.minimizeApp).toHaveBeenCalled();
  });

  it("removes the listener on unmount", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    const { unmount } = renderBack();
    await waitFor(() => expect(mocks.addListener).toHaveBeenCalled());

    unmount();

    await waitFor(() => expect(mocks.remove).toHaveBeenCalled());
  });
});
