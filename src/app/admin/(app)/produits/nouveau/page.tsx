import { ProductForm } from "@/components/admin/ProductForm";
import { PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { pickerMedia } from "@/lib/admin-data";
import { productOptions } from "@/lib/admin-product";
import { uploadInline } from "../../../actions/media";
import { saveProduct } from "../../../actions/products";

export const metadata = { title: "Nouveau produit" };

export default async function NewProduct() {
  await requireUser();
  const [{ cats, cols }, media] = await Promise.all([productOptions(), pickerMedia()]);
  return (
    <>
      <PageHead title="Nouveau produit" back={{ href: "/admin/produits", label: "Produits" }} intro="Le produit est créé en brouillon : il n’apparaîtra sur le site qu’une fois publié." />
      <ProductForm isNew action={saveProduct.bind(null, null)} categories={cats} collections={cols} media={media} upload={uploadInline}
        initial={{ name: "", slug: "", subtitle: "", description: "", details: "", status: "draft", availability: "non_renseignee", is_featured: false, sort_order: 0,
          source_page: "", source_note: "", seo_title: "", seo_description: "", categories: [], collections: [], images: [], variants: [] }} />
    </>
  );
}
