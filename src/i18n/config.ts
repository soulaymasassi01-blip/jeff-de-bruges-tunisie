/**
 * Internationalisation : le français est la langue de la V1.
 * Pour ajouter l'arabe ou l'anglais : créer ar.ts / en.ts sur le modèle de fr.ts,
 * ajouter la locale ici, puis préfixer les routes par [locale] (le champ i18n jsonb
 * des tables categories/collections/products accueille les traductions de contenu).
 */
export const locales = ["fr"] as const;
export const futureLocales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number] | (typeof futureLocales)[number];
export const defaultLocale: Locale = "fr";
export const rtlLocales: Locale[] = ["ar"];
export const dir = (l: Locale) => (rtlLocales.includes(l) ? "rtl" : "ltr");
