import { ProductCard } from "./ProductCard";
import type { ProductCard as P } from "@/lib/types";

export function ProductGrid({ products, cols = 4 }: { products: P[]; cols?: 3 | 4 }) {
  if (!products.length) return <p className="py-10 text-muted">Aucune création n’est publiée pour le moment dans cette sélection.</p>;
  return (
    <ul className={`grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 ${cols === 4 ? "md:grid-cols-3 xl:grid-cols-4" : "md:grid-cols-3"}`}>
      {products.map((p, i) => <li key={p.id}><ProductCard product={p} priority={i < 4} /></li>)}
    </ul>
  );
}
