import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { makeQueryClient, renderWithProviders } from "../test/render";
import AdminUsersPage from "./AdminUsersPage";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  setRole: vi.fn(),
  setActive: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("../api/services", () => ({
  usersApi: {
    list: mocks.list,
    setRole: mocks.setRole,
    setActive: mocks.setActive,
    remove: mocks.remove,
  },
}));

vi.mock("../context/AuthContext", () => ({
  AuthProvider: ({ children }) => children,
  useAuth: () => ({ user: { id: 1, username: "smith", role: "ADMIN" }, hasRole: () => true }),
}));

const users = [
  { id: 1, username: "smith", email: "smith@matrix.dev", role: "ADMIN", is_active: true },
  { id: 2, username: "neo", email: "neo@matrix.dev", role: "CLIENTE", is_active: true },
  {
    id: 3,
    username: "morpheus",
    email: "morpheus@matrix.dev",
    role: "GESTOR",
    is_active: false,
  },
];

function rowOf(username) {
  return screen.getByText(username).closest("tr");
}

describe("AdminUsersPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    mocks.list.mockResolvedValue(users);
    mocks.setRole.mockResolvedValue({});
    mocks.setActive.mockResolvedValue({});
    mocks.remove.mockResolvedValue(undefined);
  });

  it("renders the users and role statistics", async () => {
    renderWithProviders(<AdminUsersPage />);

    expect(await screen.findByText("smith")).toBeInTheDocument();
    expect(screen.getByText("neo")).toBeInTheDocument();
    expect(within(screen.getByText("Total").closest(".stat")).getByText("3")).toBeInTheDocument();
  });

  it("changes another user's role", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminUsersPage />);
    await screen.findByText("neo");

    await user.selectOptions(screen.getByLabelText("Rol de neo"), "GESTOR");

    await waitFor(() => {
      expect(mocks.setRole).toHaveBeenCalledWith(2, "GESTOR");
    });
  });

  it("protects the current admin from being edited", async () => {
    renderWithProviders(<AdminUsersPage />);
    await screen.findByText("smith");

    expect(screen.getByLabelText("Rol de smith")).toBeDisabled();
    expect(within(rowOf("smith")).queryByRole("button")).not.toBeInTheDocument();
  });

  it("activates an inactive user", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminUsersPage />);
    await screen.findByText("morpheus");

    await user.click(within(rowOf("morpheus")).getByRole("button", { name: "Activar" }));

    await waitFor(() => {
      expect(mocks.setActive).toHaveBeenCalledWith(3, true);
    });
  });

  it("deactivates an active user", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminUsersPage />);
    await screen.findByText("neo");

    await user.click(within(rowOf("neo")).getByRole("button", { name: "Desactivar" }));

    await waitFor(() => {
      expect(mocks.setActive).toHaveBeenCalledWith(2, false);
    });
  });

  it("does nothing when the delete confirmation is rejected", async () => {
    window.confirm.mockReturnValue(false);
    const user = userEvent.setup();
    renderWithProviders(<AdminUsersPage />);
    await screen.findByText("neo");

    await user.click(within(rowOf("neo")).getByRole("button", { name: "Eliminar" }));

    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("shows the load error with a retry button", async () => {
    mocks.list.mockRejectedValueOnce(new Error("boom"));
    const user = userEvent.setup();
    renderWithProviders(<AdminUsersPage />);

    expect(await screen.findByText("No se pudieron cargar los usuarios.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("neo")).toBeInTheDocument();
  });

  it("paginates lists longer than one page", async () => {
    const many = Array.from({ length: 25 }, (_, index) => ({
      id: index + 1,
      username: `user${index + 1}`,
      email: `user${index + 1}@matrix.dev`,
      role: "CLIENTE",
      is_active: true,
    }));
    mocks.list.mockResolvedValue(many);
    const user = userEvent.setup();
    renderWithProviders(<AdminUsersPage />);
    await screen.findByText("user1");

    expect(screen.queryByText("user21")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));

    expect(await screen.findByText("user21")).toBeInTheDocument();
    expect(screen.queryByText("user1")).not.toBeInTheDocument();
  });

  it("deletes another user", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminUsersPage />);
    await screen.findByText("neo");

    await user.click(within(rowOf("neo")).getByRole("button", { name: "Eliminar" }));

    await waitFor(() => {
      expect(mocks.remove).toHaveBeenCalledWith(2);
    });
  });

  it("shows the 409 conflict detail when changing a role", async () => {
    mocks.setRole.mockRejectedValue({
      response: { status: 409, data: { detail: "No puedes cambiar el rol del último admin" } },
    });
    const user = userEvent.setup();
    renderWithProviders(<AdminUsersPage />);
    await screen.findByText("neo");

    await user.selectOptions(screen.getByLabelText("Rol de neo"), "GESTOR");

    expect(
      await screen.findByText("No puedes cambiar el rol del último admin")
    ).toBeInTheDocument();
  });

  it("shows the network error when changing the account state", async () => {
    mocks.setActive.mockRejectedValue(new Error("Network Error"));
    const user = userEvent.setup();
    renderWithProviders(<AdminUsersPage />);
    await screen.findByText("neo");

    await user.click(within(rowOf("neo")).getByRole("button", { name: "Desactivar" }));

    expect(await screen.findByText("No hay conexión con el servidor.")).toBeInTheDocument();
  });

  it("shows the 500 fallback when deleting a user", async () => {
    mocks.remove.mockRejectedValue({ response: { status: 500, data: {} } });
    const user = userEvent.setup();
    renderWithProviders(<AdminUsersPage />);
    await screen.findByText("neo");

    await user.click(within(rowOf("neo")).getByRole("button", { name: "Eliminar" }));

    expect(await screen.findByText("No se pudo desactivar el usuario")).toBeInTheDocument();
  });

  it("invalidates the users cache after changing a role", async () => {
    const queryClient = makeQueryClient();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const user = userEvent.setup();
    renderWithProviders(<AdminUsersPage />, { queryClient });
    await screen.findByText("neo");

    await user.selectOptions(screen.getByLabelText("Rol de neo"), "GESTOR");

    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["users"] });
    });
  });
});
