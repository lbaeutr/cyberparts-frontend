import { NavLink } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export function mobileTabs({ user, hasRole }) {
  const tabs = [
    { to: "/", label: "Catálogo", icon: "◈", end: true },
    { to: "/carrito", label: "Carrito", icon: "▤", showCartCount: true },
  ];
  if (user) {
    tabs.push({ to: "/pedidos", label: "Pedidos", icon: "⌘" });
    if (hasRole("ADMIN", "GESTOR")) {
      tabs.push({ to: "/panel", label: "Panel", icon: "⚙" });
    }
    tabs.push({ to: "/perfil", label: "Perfil", icon: "☺" });
  } else {
    tabs.push({ to: "/login", label: "Entrar", icon: "⇥" });
  }
  return tabs;
}

export default function MobileTabBar({ onNavigate }) {
  const { user, hasRole } = useAuth();
  const { count } = useCart();

  return (
    <nav className="mobile-tabbar" aria-label="Navegación móvil">
      {mobileTabs({ user, hasRole }).map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) => `mobile-tab${isActive ? " active" : ""}`}
          onClick={onNavigate}
        >
          <span className="mobile-tab-icon" aria-hidden="true">
            {tab.icon}
          </span>
          <span>
            {tab.label}
            {tab.showCartCount && count > 0 ? ` (${count})` : ""}
          </span>
        </NavLink>
      ))}
    </nav>
  );
}
