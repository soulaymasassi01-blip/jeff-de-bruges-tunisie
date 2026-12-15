import { formatPrice, formatWeight } from "./money";
import type { ProductCard } from "./types";

export function priceLabel(p: Pick<ProductCard, "price_min" | "price_max">) {
  if (p.price_min === null) return "Prix sur demande";
  return p.price_min === p.price_max ? formatPrice(p.price_min) : `Dès ${formatPrice(p.price_min)}`;
}
export function weightLabel(p: Pick<ProductCard, "weight_min" | "weight_max">) {
  if (!p.weight_min) return "";
  return p.weight_min === p.weight_max ? formatWeight(p.weight_min) : `${formatWeight(p.weight_min)} – ${formatWeight(p.weight_max)}`;
}
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
export const mapsDirections = (q: string, lat?: number | null, lng?: number | null) =>
  lat != null && lng != null
    ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
