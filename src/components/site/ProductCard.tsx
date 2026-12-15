import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ImageOff } from "lucide-react";
import { priceLabel, weightLabel } from "@/lib/format";
import type { ProductCard as P } from "@/lib/types";

export function ProductCard({ product, priority = false, sizes = "(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw" }: {
  product: P; priority?: boolean; sizes?: string;
}) {
  const col = product.collections[0];
  return (
    <article className="group relative flex h-full flex-col">
      <div className="img-zoom relative aspect-[4/5] overflow-hidden bg-cream">
        {product.image ? (
          <Image src={product.image.url} alt={product.image.alt || product.name} fill sizes={sizes} priority={priority}
            className="object-cover" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted">
            <ImageOff aria-hidden className="h-6 w-6" /><span className="text-xs">Photo à venir</span>
          </div>
        )}
        {product.subtitle && (
          <span className="absolute left-3 top-3 bg-paper/95 px-2.5 py-1 text-[0.65rem] uppercase tracking-[0.18em] text-chocolate">{product.subtitle}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 pt-4">
        {col && <p className="eyebrow !text-[0.62rem] text-teal-ink">{col.name}</p>}
        <h3 className="font-display text-[1.2rem] leading-snug text-chocolate">
          <Link href={`/produits/${product.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        <p className="text-sm text-muted">
          {weightLabel(product)}
          {product.variant_count > 1 && <> · {product.variant_count} formats</>}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <p className="text-[0.98rem] font-medium tabular-nums text-ink">{priceLabel(product)}</p>
          <span className="inline-flex items-center gap-1 text-[0.7rem] uppercase tracking-[0.16em] text-chocolate transition-colors group-hover:text-teal-ink">
            Découvrir <ArrowUpRight aria-hidden className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
      {/* Focus visible sur toute la carte */}
      <span aria-hidden className="pointer-events-none absolute inset-0 hidden ring-2 ring-teal ring-offset-4 ring-offset-paper group-has-[a:focus-visible]:block" />
    </article>
  );
}
