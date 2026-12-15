import "server-only";
import { cache } from "react";
import { sql } from "./db";
import { mediaUrl } from "./storage";

export type Settings = {
  general: { site_name: string; country_label: string; tagline: string; description: string; french_site_url: string };
  contact: { email: string; phone: string; quote_intro: string };
  social: { instagram_url: string; instagram_handle: string; facebook_url: string };
  whatsapp: { number: string; confirmed: boolean; default_message: string };
  notifications: { recipients: string; enabled: boolean };
  catalogue_pdf: { media_id: string; public: boolean; label: string };
  seo: { default_title: string; default_description: string; og_media_id: string; google_verification: string };
  legal: { mentions: string; privacy: string; updated_on: string };
};

export const DEFAULT_SETTINGS: Settings = {
  general: {
    site_name: "Jeff de Bruges Tunisie",
    country_label: "Tunisie",
    tagline: "Chocolatier cacaoculteur",
    description: "Chocolats, ballotins, coffrets et présentations artisanales Jeff de Bruges en Tunisie.",
    french_site_url: "https://www.jeff-de-bruges.com/",
  },
  contact: {
    email: "jeff.de.bruges.tunisie@gmail.com",
    phone: "+216 71 767 801",
    quote_intro: "N’hésitez pas à nous demander votre devis personnalisé.",
  },
  social: { instagram_url: "https://www.instagram.com/jeffdebrugestunisie/", instagram_handle: "jeffdebrugestunisie", facebook_url: "" },
  whatsapp: { number: "", confirmed: false, default_message: "Bonjour, je souhaite me renseigner sur un produit Jeff de Bruges." },
  notifications: { recipients: "", enabled: true },
  catalogue_pdf: { media_id: "", public: false, label: "Catalogue cadeaux entreprise 2026/2027" },
  seo: {
    default_title: "Jeff de Bruges Tunisie — Chocolatier, coffrets et cadeaux chocolat",
    default_description: "Découvrez les chocolats Jeff de Bruges en Tunisie : ballotins, coffrets, spécialités et présentations artisanales. Boutiques à El Menzah 5 et Carrefour La Marsa. Cadeaux d’entreprise sur devis.",
    og_media_id: "",
    google_verification: "",
  },
  legal: { mentions: "", privacy: "", updated_on: "" },
};

/** Réglages fusionnés avec les valeurs par défaut, plus l'URL résolue de l'image de partage. */
export const getSettings = cache(async (): Promise<Settings & { og_image_url: string | null }> => {
  const rows = await sql<{ key: keyof Settings; value: Record<string, unknown> }[]>`select key, value from site_settings`;
  const s = structuredClone(DEFAULT_SETTINGS) as Record<string, Record<string, unknown>>;
  for (const r of rows) if (r.key in s) s[r.key] = { ...s[r.key], ...r.value };
  const settings = s as unknown as Settings;
  let og: string | null = null;
  const id = settings.seo.og_media_id;
  if (/^[0-9a-f-]{36}$/i.test(id)) {
    const [m] = await sql<{ storage: string; path: string }[]>`select storage, path from media where id = ${id} and mime_type like 'image/%' and rights_status <> 'refuse'`;
    if (m) og = mediaUrl(m);
  }
  return { ...settings, og_image_url: og };
});

/** Numéro WhatsApp exploitable (format international sans « + ») ou null si non confirmé. */
export function whatsappNumber(s: Settings): string | null {
  const n = s.whatsapp.number.replace(/\D/g, "");
  return s.whatsapp.confirmed && n.length >= 8 ? n : null;
}
