import Link from "next/link";
import { notFound } from "next/navigation";
import { Copy, Eye, Trash2 } from "lucide-react";
import { ConfirmAction } from "@/components/admin/client";
import { ProductForm } from "@/components/admin/ProductForm";
import { Badge, btnGhost, Flash, PageHead } from "@/components/admin/ui";
import { PRODUCT_STATUS, uuidOrNull } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { pickerMedia } from "@/lib/admin-data";
import { productDraft, productOptions } from "@/lib/admin-product";
import { uploadInline } from "../../../actions/media";
import { deleteProduct, duplicateProduct, saveProduct } from "../../../actions/products";

export const metadata = { title: "Modifier un produit" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const user = await requireUser();
  const id = uuidOrNull((await params).id);
  if (!id) notFound();
  const { ok } = await searchParams;
  const [p, { cats, cols }, media] = await Promise.all([productDraft(id), productOptions(), pickerMedia()]);
  if (!p) notFound();
  return (
    <>
      <PageHead title={p.name} back={{ href: "/admin/produits", label: "Produits" }}
        intro={undefined}
        actions={<>
          <Badge tone={p.status === "published" ? "green" : p.status === "draft" ? "amber" : "gray"}>{PRODUCT_STATUS[p.status]}</Badge>
          <Link href={p.status === "published" ? `/produits/${p.slug}` : `/apercu/produits/${p.slug}`} target="_blank" className={btnGhost}><Eye aria-hidden className="h-4 w-4" /> {p.status === "published" ? "Voir sur le site" : "Aperçu"}</Link>
          <form action={duplicateProduct}><input type="hidden" name="id" value={p.id} /><button className={btnGhost}><Copy aria-hidden className="h-4 w-4" /> Dupliquer</button></form>
          {user.role === "admin" && (
            <ConfirmAction action={deleteProduct} fields={{ id: p.id }} label={<><Trash2 aria-hidden className="h-4 w-4" /> Supprimer</>}
              title={`Supprimer « ${p.name} » ?`} body="Le produit, ses formats et ses associations seront supprimés définitivement (les photos restent dans la médiathèque). Pour simplement le masquer, choisissez plutôt le statut « Archivé »." confirmLabel="Supprimer définitivement" />
          )}
        </>} />
      <Flash ok={ok === "cree" ? "Produit créé. Complétez-le puis publiez-le." : ok === "duplique" ? "Copie créée en brouillon. Pensez à modifier le nom et l’adresse." : undefined} />
      <ProductForm isNew={false} action={saveProduct.bind(null, p.id)} categories={cats} collections={cols} media={media} upload={uploadInline} initial={p} />
    </>
  );
}
