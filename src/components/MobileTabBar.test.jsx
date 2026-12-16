import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import MobileTabBar from "./MobileTabBar";

const mocks = vi.hoisted(() => ({
  auth: { user: null, hasRole: vi.fn() },
  count: 0,
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: mocks.auth.user, hasRole: mocks.auth.hasRole }),
}));

vi.mock("../context/CartContext", () => ({
  useCart: () => ({ count: mocks.count }),
}));

function renderTabs(onNavigate = vi.fn()) {
  return render(
    <MemoryRouter>
      <MobileTabBar onNavigate={onNavigate} />
    </MemoryRouter>
  );
}

describe("MobileTabBar", () => {
  beforeEach(() => {
    mocks.auth.user = null;
    mocks.auth.hasRole.mockReset().mockReturnValue(false);
    mocks.count = 0;
  });

  it("shows catalog, cart and login for guests", () => {
    renderTabs();

    expect(screen.getByRole("link", { name: "Catálogo" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Carrito" })).toHaveAttribute("href", "/carrito");
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login");
    expect(screen.queryByRole("link", { name: "Pedidos" })).not.toBeInTheDocument();
  });

  it("shows client tabs with the cart count", () => {
    mocks.auth.user = { username: "neo", role: "CLIENTE" };
    mocks.count = 3;
    renderTabs();

    expect(screen.getByRole("link", { name: "Carrito (3)" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pedidos" })).toHaveAttribute("href", "/pedidos");
    expect(screen.getByRole("link", { name: "Perfil" })).toHaveAttribute("href", "/perfil");
    expect(screen.queryByRole("link", { name: "Panel" })).not.toBeInTheDocument();
  });

  it("adds the panel tab for staff", () => {
    mocks.auth.user = { username: "trinity", role: "GESTOR" };
    mocks.auth.hasRole.mockImplementation((...roles) => roles.includes("GESTOR"));
    renderTabs();

    expect(screen.getByRole("link", { name: "Panel" })).toHaveAttribute("href", "/panel");
  });

  it("closes the sidebar when navigating", async () => {
    const onNavigate = vi.fn();
    const user = userEvent.setup();
    renderTabs(onNavigate);

    await user.click(screen.getByRole("link", { name: "Carrito" }));

    expect(onNavigate).toHaveBeenCalled();
  });
});
