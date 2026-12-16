export type MediaRef = { id: string; url: string; alt: string; width: number | null; height: number | null };

export type VariantRow = {
  id: string; label: string; price_millimes: number | null; weight_g: number | null;
  pieces_min: number | null; pieces_max: number | null; size_label: string; availability: string; sku: string | null;
};

export type ProductCard = {
  id: string; slug: string; name: string; subtitle: string; is_featured: boolean; availability: string;
  image: MediaRef | null; price_min: number | null; price_max: number | null;
  weight_min: number | null; weight_max: number | null; variant_count: number;
  collections: { slug: string; name: string }[]; categories: { slug: string; name: string; parent_slug: string | null }[];
  variants: { label: string; price_millimes: number | null; weight_g: number | null }[];
  search_text: string; sort_order: number;
};

export type ProductDetail = ProductCard & {
  description: string; details: string; status: string; source_page: number | null;
  seo_title: string; seo_description: string; images: MediaRef[]; variant_rows: VariantRow[]; updated_at: string;
};

export type Category = {
  id: string; slug: string; name: string; description: string; parent_id: string | null; parent_slug: string | null;
  cover: MediaRef | null; sort_order: number; product_count: number;
};

export type Collection = {
  id: string; slug: string; name: string; tagline: string; description: string; kind: string; theme: string;
  cover: MediaRef | null; is_featured: boolean; sort_order: number; product_count: number;
};

export type Store = {
  id: string; slug: string; name: string; address: string; city: string; phones: string[]; email: string;
  opening_hours: string; latitude: number | null; longitude: number | null; location_verified: boolean;
  maps_query: string; description: string; image: MediaRef | null;
};

export type Recipe = {
  id: string; slug: string; name: string; family: string; description: string; allergens: number[];
  is_seasonal: boolean; image: MediaRef | null; source_page: number | null;
};

export type HomeSection = {
  key: string; label: string; eyebrow: string; title: string; subtitle: string; body: string;
  cta_label: string; cta_href: string; cta2_label: string; cta2_href: string;
  media: MediaRef | null; data: Record<string, unknown>; is_visible: boolean; sort_order: number;
};

export type Occasion = { id: string; slug: string; name: string; description: string; href: string; media: MediaRef | null };
export type InstagramPost = { id: string; permalink: string; caption: string; media: MediaRef };
export type Banner = { id: string; text: string; link_label: string; link_href: string };
