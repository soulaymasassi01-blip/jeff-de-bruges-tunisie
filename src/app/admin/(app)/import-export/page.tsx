import { Download } from "lucide-react";
import { BulkPriceForm, ImportForm } from "@/components/admin/ImportTools";
import { btnGhost, Card, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { CSV_COLUMNS } from "@/lib/catalogue-io";
import { sql } from "@/lib/db";

export const metadata = { title: "Import / export" };

export default async function ImportExport() {
  const user = await requireUser();
  const [collections, categories] = await Promise.all([
    sql<{ id: string; name: string }[]>`select id, name from collections order by sort_order, name`,
    sql<{ id: string; name: string }[]>`select id, name from categories order by sort_order, name`,
  ]);
  return (
    <>
      <PageHead title="Import / export" intro="Exportez le catalogue, modifiez-le dans un tableur, puis réimportez-le. Rien n’est jamais supprimé par un import." />
      <div className="flex flex-col gap-6">
        <Card title="Exporter le catalogue">
          <p className="mb-4 text-sm text-muted">Une ligne par variante. Le fichier CSV s’ouvre directement dans Excel ; les prix sont au format 50,500 (dinars,millimes).</p>
          <div className="flex flex-wrap gap-3">
            <a href="/admin/import-export/export?format=csv" className={btnGhost}><Download aria-hidden className="h-4 w-4" />Catalogue (CSV)</a>
            <a href="/admin/import-export/export?format=json" className={btnGhost}><Download aria-hidden className="h-4 w-4" />Catalogue complet (JSON)</a>
          </div>
        </Card>
        <Card title="Importer des produits (CSV)">
          <div className="mb-4 space-y-2 text-sm text-muted">
            <p>Partez de l’export ci-dessus. Colonnes reconnues : <code className="text-xs">{CSV_COLUMNS.join(" ; ")}</code>.</p>
            <p>Un produit est reconnu par son adresse (<code>produit_slug</code>) ; une variante par sa référence (<code>variante_sku</code>), sinon par son libellé. Les nouveaux produits sont créés en brouillon. Catégories et collections : adresses séparées par « | ». L’import est d’abord analysé : rien n’est enregistré avant votre confirmation.</p>
          </div>
          <ImportForm />
        </Card>
        {user.role === "admin" ? (
          <Card title="Mise à jour groupée des prix">
            <p className="mb-4 text-sm text-muted">Appliquez une hausse ou une baisse en pourcentage. Pour modifier un prix précis, ouvrez la fiche du produit ou utilisez l’import CSV. Chaque modification est consignée dans le journal.</p>
            <BulkPriceForm collections={collections} categories={categories} />
          </Card>
        ) : <p className="text-sm text-muted">La mise à jour groupée des prix est réservée aux administrateurs.</p>}
      </div>
    </>
  );
}
