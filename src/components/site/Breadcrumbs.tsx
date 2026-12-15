import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { JsonLd } from "./JsonLd";

export type Crumb = { name: string; href?: string };

export function Breadcrumbs({ items, tone = "dark" }: { items: Crumb[]; tone?: "dark" | "light" }) {
  const all: Crumb[] = [{ name: "Accueil", href: "/" }, ...items];
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  return (
    <nav aria-label="Fil d’Ariane" className={`text-[0.78rem] ${tone === "light" ? "text-cream/80" : "text-muted"}`}>
      <ol className="flex flex-wrap items-center gap-1.5">
        {all.map((c, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight aria-hidden className="h-3 w-3 opacity-60" />}
            {c.href && i < all.length - 1 ? (
              <Link href={c.href} className="link-underline hover:text-current">{c.name}</Link>
            ) : (
              <span aria-current={i === all.length - 1 ? "page" : undefined}>{c.name}</span>
            )}
          </li>
        ))}
      </ol>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, ...(c.href ? { item: new URL(c.href, base).toString() } : {}) })),
      }} />
    </nav>
  );
}
