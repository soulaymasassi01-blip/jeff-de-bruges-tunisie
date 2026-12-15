"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, FileText, MessageSquare, Phone, Share2 } from "lucide-react";
import { WhatsApp as WhatsAppIcon } from "@/components/site/SocialIcons";
import { formatPrice, formatWeight } from "@/lib/money";
import type { VariantRow } from "@/lib/types";
import { t } from "@/i18n/fr";

const pieces = (v: VariantRow) =>
  v.pieces_min ? (v.pieces_max && v.pieces_max !== v.pieces_min ? `${v.pieces_min} à ${v.pieces_max} chocolats` : `${v.pieces_min} chocolats`) : "";

export function ProductPurchase({ name, slug, url, variants, whatsapp }: {
  name: string; slug: string; url: string; variants: VariantRow[]; whatsapp: string | null;
}) {
  const [sel, setSel] = useState(0);
  const [copied, setCopied] = useState(false);
  const v = variants[sel];
  const label = v && variants.length > 1 ? `${name} — ${v.label}` : name;
  const query = new URLSearchParams({ produit: slug, ...(v && variants.length > 1 ? { format: v.label } : {}) }).toString();

  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: name, url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true); setTimeout(() => setCopied(false), 2500);
    } catch { /* partage annulé */ }
  };
  const wa = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Bonjour, je souhaite me renseigner sur : ${label}${v?.price_millimes != null ? ` (${formatPrice(v.price_millimes)})` : ""}.\n${url}`)}`
    : null;

  return (
    <div className="flex flex-col gap-6">
      {v && (
        <div className="flex flex-col gap-1">
          <p className="font-display text-3xl tabular-nums text-chocolate" aria-live="polite">{formatPrice(v.price_millimes)}</p>
          <p className="text-sm text-muted">{[v.weight_g ? formatWeight(v.weight_g) : "", pieces(v), v.size_label].filter(Boolean).join(" · ")}</p>
        </div>
      )}

      {variants.length > 1 && (
        <fieldset>
          <legend className="field-label mb-3">{t.product.variant} — {variants.length} possibilités</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {variants.map((x, k) => (
              <label key={x.id} className={`relative flex cursor-pointer flex-col gap-0.5 border px-3 py-2.5 text-left transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal ${k === sel ? "border-chocolate bg-chocolate text-cream" : "border-sand-dark/70 hover:border-chocolate"}`}>
                <input type="radio" name="format" value={k} checked={k === sel} onChange={() => setSel(k)} className="sr-only" />
                <span className="text-sm font-medium">{x.label}</span>
                <span className={`text-xs tabular-nums ${k === sel ? "text-cream/80" : "text-muted"}`}>{formatPrice(x.price_millimes)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-col gap-3">
        <Link href={`/contact?${query}`} className="btn btn-primary w-full"><MessageSquare aria-hidden className="h-4 w-4" /> {t.product.ask}</Link>
        <div className="grid gap-3 sm:grid-cols-2">
          <a href="#boutiques" className="btn btn-outline text-chocolate"><Phone aria-hidden className="h-4 w-4" /> {t.product.contactStore}</a>
          <Link href={`/cadeaux-entreprise?${query}#devis`} className="btn btn-outline text-chocolate"><FileText aria-hidden className="h-4 w-4" /> {t.product.quote}</Link>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-teal-ink link-underline">
              <WhatsAppIcon className="h-4 w-4" /> {t.product.whatsapp}
            </a>
          )}
          <button type="button" onClick={share} className="inline-flex items-center gap-2 text-sm text-chocolate link-underline">
            {copied ? <Check aria-hidden className="h-4 w-4" /> : <Share2 aria-hidden className="h-4 w-4" />} {copied ? t.product.copied : t.product.share}
          </button>
        </div>
      </div>
    </div>
  );
}
