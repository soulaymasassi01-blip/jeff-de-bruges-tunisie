import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { ProductGrid } from "@/components/site/ProductGrid";
import { searchProducts } from "@/lib/search";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), { title: "Recherche", path: "/recherche", noindex: true });
}

type Props = { searchParams: Promise<{ q?: string }> };

export default async function SearchPage({ searchParams }: Props) {
  const q = ((await searchParams).q ?? "").slice(0, 100).trim();
  const results = q ? await searchProducts(q, 60) : [];
  return (
    <>
      <PageHeader crumbs={[{ name: "Recherche" }]} title={q ? `Résultats pour « ${q} »` : "Rechercher"}
        intro={q ? `${results.length} ${results.length > 1 ? "créations trouvées" : "création trouvée"}.` : undefined}>
        <form action="/recherche" role="search" className="flex max-w-xl gap-3 pt-2">
          <label htmlFor="q" className="sr-only">Rechercher un produit</label>
          <input id="q" name="q" type="search" defaultValue={q} className="field" placeholder="Ballotin, gianduja, céramique…" />
          <button className="btn btn-primary" type="submit">Rechercher</button>
        </form>
      </PageHeader>
      <section className="container-site py-14">
        {!q ? null : results.length === 0 ? (
          <div className="flex flex-col items-start gap-4">
            <p className="font-display text-2xl text-chocolate">Aucune création ne correspond à « {q} ».</p>
            <p className="text-muted">Vérifiez l’orthographe ou parcourez le catalogue complet.</p>
            <Link href="/catalogue" className="btn btn-outline text-chocolate">Voir le catalogue</Link>
          </div>
        ) : <ProductGrid products={results} />}
      </section>
    </>
  );
}
