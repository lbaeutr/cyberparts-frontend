import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import GitHubLoginButton from "./GitHubLoginButton";

const browser = vi.hoisted(() => ({ open: vi.fn() }));

vi.mock("@capacitor/browser", () => ({
  Browser: { open: browser.open },
}));

describe("GitHubLoginButton", () => {
  beforeEach(() => {
    delete window.Capacitor;
    browser.open.mockReset();
  });

  afterEach(() => {
    delete window.Capacitor;
  });

  it("links to the web OAuth start endpoint on the web", () => {
    render(<GitHubLoginButton />);

    expect(screen.getByRole("link", { name: "Entrar con GitHub" })).toHaveAttribute(
      "href",
      "/api/auth/oauth/github/start"
    );
  });

  it("opens the mobile OAuth flow in the system browser on native", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    browser.open.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<GitHubLoginButton />);

    const link = screen.getByRole("link", { name: "Entrar con GitHub" });
    expect(link).toHaveAttribute("href", "/api/auth/oauth/github/start?mobile=true");

    await user.click(link);

    expect(browser.open).toHaveBeenCalledWith({
      url: "/api/auth/oauth/github/start?mobile=true",
    });
  });

  it("shows an error when the system browser cannot be opened", async () => {
    window.Capacitor = { isNativePlatform: () => true };
    browser.open.mockRejectedValue(new Error("browser unavailable"));
    const user = userEvent.setup();
    render(<GitHubLoginButton />);

    await user.click(screen.getByRole("link", { name: "Entrar con GitHub" }));

    expect(
      await screen.findByText("No se pudo abrir el navegador para iniciar sesión con GitHub.")
    ).toBeInTheDocument();
  });
});
