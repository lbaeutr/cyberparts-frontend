import { screen } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { Route, Routes } from "react-router-dom";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import AppLayout from "../layouts/AppLayout";
import AdminUsersPage from "../pages/AdminUsersPage";
import CartPage from "../pages/CartPage";
import CatalogPage from "../pages/CatalogPage";
import DashboardPage from "../pages/DashboardPage";
import LoginPage from "../pages/LoginPage";
import OrdersPage from "../pages/OrdersPage";
import ProfilePage from "../pages/ProfilePage";
import RegisterPage from "../pages/RegisterPage";
import { renderWithProviders } from "./render";

expect.extend(toHaveNoViolations);

const mocks = vi.hoisted(() => ({
  productsList: vi.fn(),
  usersList: vi.fn(),
  ordersList: vi.fn(),
  oauthAccounts: vi.fn(),
  auth: { current: null },
}));

vi.mock("../api/services", () => ({
  productsApi: {
    list: mocks.productsList,
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
  usersApi: {
    list: mocks.usersList,
    setRole: vi.fn(),
    setActive: vi.fn(),
    remove: vi.fn(),
  },
  ordersApi: {
    list: mocks.ordersList,
    create: vi.fn(),
    setStatus: vi.fn(),
  },
  authApi: {
    oauthAccounts: mocks.oauthAccounts,
    changePassword: vi.fn(),
    startGithubLink: vi.fn(),
    unlinkGithub: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    exchangeOAuth: vi.fn(),
  },
}));

vi.mock("../context/AuthContext", () => ({
  AuthProvider: ({ children }) => children,
  useAuth: () => mocks.auth.current,
}));

const products = [
  {
    id: 1,
    name: "Servomotor X1",
    description: "Servomotor de precisión para ensamblajes industriales.",
    category: "Servomotores",
    price: "99.99",
    stock: 4,
    image_url: null,
    is_active: true,
  },
];

const users = [
  {
    id: 1,
    username: "smith",
    email: "smith@matrix.dev",
    role: "ADMIN",
    is_active: true,
  },
  {
    id: 2,
    username: "neo",
    email: "neo@matrix.dev",
    role: "CLIENTE",
    is_active: true,
  },
];

const orders = [
  {
    id: 5,
    user_id: 2,
    username: "neo",
    status: "PENDING",
    total: "20.00",
    created_at: "2026-10-19T10:00:00Z",
    items: [
      {
        id: 1,
        product_id: 1,
        product_name: "Servomotor X1",
        quantity: 2,
        unit_price: "10.00",
      },
    ],
  },
];

function authAs(overrides = {}) {
  return {
    user: {
      id: 1,
      username: "smith",
      email: "smith@matrix.dev",
      role: "ADMIN",
      has_password: true,
    },
    initializing: false,
    hasRole: () => true,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
    ...overrides,
  };
}

function renderPage(ui, { route = "/", auth = authAs() } = {}) {
  mocks.auth.current = auth;
  return renderWithProviders(<main>{ui}</main>, { route });
}

async function expectNoViolations(node) {
  const results = await axe(node, {
    rules: { "color-contrast": { enabled: false } },
  });
  expect(results).toHaveNoViolations();
}

describe("Accesibilidad (jest-axe)", () => {
  beforeAll(() => {
    document.documentElement.lang = "es";
    document.title = "CyberParts";
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.productsList.mockResolvedValue(products);
    mocks.usersList.mockResolvedValue(users);
    mocks.ordersList.mockResolvedValue(orders);
    mocks.oauthAccounts.mockResolvedValue({ github: null });
  });

  it("LoginPage no tiene violaciones", async () => {
    const { container } = renderPage(<LoginPage />, { auth: authAs({ user: null }) });

    await screen.findByRole("heading", { name: "Iniciar sesión" });
    await expectNoViolations(container);
  });

  it("RegisterPage no tiene violaciones", async () => {
    const { container } = renderPage(<RegisterPage />, { auth: authAs({ user: null }) });

    await screen.findByRole("heading", { name: "Crear cuenta" });
    await expectNoViolations(container);
  });

  it("CatalogPage no tiene violaciones", async () => {
    const { container } = renderPage(<CatalogPage />);

    await screen.findByText("Servomotor X1");
    await expectNoViolations(container);
  });

  it("CartPage vacía no tiene violaciones", async () => {
    const { container } = renderPage(<CartPage />);

    await screen.findByRole("heading", { name: "Tu carrito está vacío" });
    await expectNoViolations(container);
  });

  it("OrdersPage no tiene violaciones", async () => {
    const { container } = renderPage(<OrdersPage />);

    await screen.findByText("Pedido #5");
    await expectNoViolations(container);
  });

  it("ProfilePage no tiene violaciones", async () => {
    const { container } = renderPage(<ProfilePage />);

    await screen.findByRole("button", { name: "Vincular GitHub" });
    await expectNoViolations(container);
  });

  it("DashboardPage no tiene violaciones", async () => {
    const { container } = renderPage(<DashboardPage />);

    await screen.findByText("Servomotor X1");
    await expectNoViolations(container);
  });

  it("AdminUsersPage no tiene violaciones", async () => {
    const { container } = renderPage(<AdminUsersPage />);

    await screen.findByText("neo");
    await expectNoViolations(container);
  });

  it("AppLayout con catálogo no tiene violaciones", async () => {
    mocks.auth.current = authAs();
    const { container } = renderWithProviders(
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<CatalogPage />} />
        </Route>
      </Routes>
    );

    await screen.findByText("Servomotor X1");
    await expectNoViolations(container);
  });
});
