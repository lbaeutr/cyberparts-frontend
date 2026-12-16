import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { productsApi } from "../api/services";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { categoryIcon, money } from "../utils/format";
import { hapticTap } from "../utils/nativeFeedback";
import { shareProduct } from "../utils/share";
import { canShop as userCanShop } from "../utils/roles";
import { safeImageUrl } from "../utils/urls";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const { notify } = useToast();
  const { hasRole } = useAuth();
  const [qty, setQty] = useState(1);
  const [sharing, setSharing] = useState(false);

  const {
    data: product,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["product", id],
    queryFn: () => productsApi.get(id),
  });

  if (isLoading)
    return (
      <div className="loading" role="status">
        Cargando componente...
      </div>
    );
  if (error) {
    const status = error.response?.status;
    const message =
      status === 404
        ? "Producto no encontrado."
        : status === 403
          ? "No tienes permiso para ver este producto."
          : "No se pudo cargar el producto.";
    return (
      <>
        <div className="alert error" role="alert">
          {message}
        </div>
        {status !== 404 && status !== 403 && (
          <button className="btn ghost" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? "Reintentando..." : "Reintentar"}
          </button>
        )}
        <Link className="btn sm ghost" to="/" style={{ marginLeft: "0.5rem" }}>
          ← Volver al catálogo
        </Link>
      </>
    );
  }

  const canShop = userCanShop(hasRole);
  const imageUrl = safeImageUrl(product.image_url);

  const handleShare = async () => {
    setSharing(true);
    try {
      const result = await shareProduct(product);
      if (result === "copied") notify("Enlace del producto copiado al portapapeles.", "ok");
      if (result === "unavailable") notify("Este dispositivo no permite compartir.", "error");
    } catch {
      notify("No se pudo compartir el producto.", "error");
    } finally {
      setSharing(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <Link className="btn sm ghost" to="/">
          ← Volver al catálogo
        </Link>
      </div>

      <div className="card detail-grid">
        <div className="product-thumb" style={{ height: 220, fontSize: "4rem" }}>
          {imageUrl ? (
            <img className="product-thumb-img" src={imageUrl} alt={product.name} />
          ) : (
            categoryIcon(product.category)
          )}
        </div>
        <div>
          <span className="eyebrow">{product.category}</span>
          <h1>{product.name}</h1>
          <p className="muted">{product.description}</p>
          <p className="product-price" style={{ fontSize: "1.6rem" }}>
            {money(product.price)}
          </p>
          <p className="muted" style={{ fontSize: "0.85rem" }}>
            Disponibilidad: {product.stock} unidades
          </p>

          <div className="row" style={{ marginTop: "0.75rem" }}>
            <button
              type="button"
              className="btn sm ghost"
              onClick={handleShare}
              disabled={sharing}
              aria-label={`Compartir ${product.name}`}
            >
              {sharing ? "Compartiendo..." : "Compartir"}
            </button>
          </div>

          {canShop && (
            <div className="row" style={{ marginTop: "1rem" }}>
              <input
                aria-label="Cantidad"
                type="number"
                className="qty-input"
                min={1}
                max={product.stock}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
              />
              <button
                className="btn primary"
                disabled={product.stock <= 0}
                onClick={() => {
                  add(product, qty);
                  hapticTap();
                  navigate("/carrito");
                }}
              >
                Añadir al carrito
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
