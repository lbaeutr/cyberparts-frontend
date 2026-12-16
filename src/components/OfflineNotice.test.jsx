import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import OfflineNotice from "./OfflineNotice";

function setOnline(value) {
  Object.defineProperty(navigator, "onLine", { configurable: true, value });
}

describe("OfflineNotice", () => {
  afterEach(() => {
    setOnline(true);
  });

  it("is hidden when the browser is online", () => {
    setOnline(true);
    render(<OfflineNotice />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows an offline banner when the connection drops", () => {
    setOnline(true);
    render(<OfflineNotice />);

    act(() => {
      setOnline(false);
      window.dispatchEvent(new Event("offline"));
    });

    expect(screen.getByRole("status")).toHaveTextContent("Sin conexión");

    act(() => {
      setOnline(true);
      window.dispatchEvent(new Event("online"));
    });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("starts visible if the browser is already offline", () => {
    setOnline(false);
    render(<OfflineNotice />);

    expect(screen.getByRole("status")).toHaveTextContent("Sin conexión");
  });
});
