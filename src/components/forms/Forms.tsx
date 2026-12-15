"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { submitContact, submitQuote, type FormState } from "@/app/actions/forms";

const initial: FormState = { ok: false, message: "" };

function Field({ name, label, error, required, hint, children }: {
  name: string; label: string; error?: string; required?: boolean; hint?: string; children: React.ReactElement;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={`f-${name}`} className="field-label">
        {label}{required ? <span aria-hidden className="text-copper"> *</span> : <span className="font-normal normal-case tracking-normal text-muted"> (facultatif)</span>}
      </label>
      {children}
      {hint && !error && <p id={`f-${name}-hint`} className="text-xs text-muted">{hint}</p>}
      {error && <p id={`f-${name}-err`} className="text-xs text-[#9b2c1f]" role="alert">{error}</p>}
    </div>
  );
}

const a11y = (name: string, state: FormState, hint?: boolean) => ({
  id: `f-${name}`, name,
  "aria-invalid": state.errors?.[name] ? true : undefined,
  "aria-describedby": state.errors?.[name] ? `f-${name}-err` : hint ? `f-${name}-hint` : undefined,
});

function Shell({ state, pending, token, submit, children, formRef, action }: {
  state: FormState; pending: boolean; token: string; submit: string; children: React.ReactNode;
  formRef: React.RefObject<HTMLFormElement | null>; action: (fd: FormData) => void;
}) {
  if (state.ok) {
    return (
      <div role="status" className="flex flex-col items-start gap-4 border border-teal/40 bg-paper p-8">
        <CheckCircle2 aria-hidden className="h-8 w-8 text-teal" />
        <p className="font-display text-2xl text-chocolate">{state.message}</p>
        <p className="text-sm text-muted">Une question urgente ? Appelez directement l’une de nos boutiques.</p>
        <Link href="/boutiques" className="btn btn-outline text-chocolate">Voir nos boutiques</Link>
      </div>
    );
  }
  return (
    <form ref={formRef} action={action} noValidate className="relative flex flex-col gap-6"
      onSubmit={(ev) => {
        // Avec JavaScript : on évite la remise à zéro automatique du formulaire en cas d'erreur de saisie.
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => action(fd));
      }}>
      {state.message && (
        <p role="alert" className="border-l-2 border-copper bg-cream px-4 py-3 text-sm text-ink">{state.message}</p>
      )}
      <input type="hidden" name="_t" value={token} />
      {/* Pot de miel anti-robots : masqué aux personnes et aux lecteurs d’écran */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>Site web<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {children}
      <div className="flex flex-col gap-3">
        <label className="flex items-start gap-3 text-sm text-ink/90">
          <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-chocolate)]"
            aria-invalid={state.errors?.consent ? true : undefined} aria-describedby={state.errors?.consent ? "f-consent-err" : undefined} />
          <span>J’accepte que mes informations soient utilisées pour répondre à ma demande, conformément à la{" "}
            <Link href="/politique-de-confidentialite" className="link-underline text-teal-ink">politique de confidentialité</Link>.</span>
        </label>
        {state.errors?.consent && <p id="f-consent-err" role="alert" className="text-xs text-[#9b2c1f]">{state.errors.consent}</p>}
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary w-full sm:w-fit">
        {pending && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />} {pending ? "Envoi en cours…" : submit}
      </button>
      <p className="text-xs text-muted">Les champs marqués d’un astérisque (<span className="text-copper">*</span>) sont obligatoires.</p>
    </form>
  );
}

function useFocusFirstError(state: FormState, ref: React.RefObject<HTMLFormElement | null>) {
  useEffect(() => {
    if (!state.errors) return;
    ref.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
  }, [state, ref]);
}

export function QuoteForm({ token, defaults }: { token: string; defaults?: { products?: string } }) {
  const [state, action, pending] = useActionState(submitQuote, initial);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(state, ref);
  const e = state.errors ?? {};
  return (
    <Shell state={state} pending={pending} token={token} submit="Envoyer ma demande de devis" formRef={ref} action={action}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="company" label="Société" required error={e.company}><input {...a11y("company", state)} className="field" autoComplete="organization" required /></Field>
        <Field name="full_name" label="Nom et prénom" required error={e.full_name}><input {...a11y("full_name", state)} className="field" autoComplete="name" required /></Field>
        <Field name="phone" label="Téléphone" required error={e.phone}><input {...a11y("phone", state)} type="tel" className="field" autoComplete="tel" inputMode="tel" required /></Field>
        <Field name="email" label="E-mail" required error={e.email}><input {...a11y("email", state)} type="email" className="field" autoComplete="email" required /></Field>
      </div>
      <Field name="products_wanted" label="Produits souhaités" error={e.products_wanted} hint="Ex. : 40 ballotins n°2, 10 coupes en céramique…">
        <textarea {...a11y("products_wanted", state, true)} rows={3} className="field" defaultValue={defaults?.products ?? ""} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field name="quantity" label="Quantité" error={e.quantity}><input {...a11y("quantity", state)} className="field" inputMode="numeric" /></Field>
        <Field name="budget" label="Budget" error={e.budget}>
          <select {...a11y("budget", state)} className="field" defaultValue="">
            <option value="">Non précisé</option>
            <option>Moins de 1 000 DT</option><option>1 000 à 5 000 DT</option><option>5 000 à 15 000 DT</option><option>Plus de 15 000 DT</option>
          </select>
        </Field>
        <Field name="desired_date" label="Date souhaitée" error={e.desired_date}><input {...a11y("desired_date", state)} type="date" className="field" /></Field>
      </div>
      <Field name="occasion" label="Occasion" error={e.occasion}>
        <select {...a11y("occasion", state)} className="field" defaultValue="">
          <option value="">Non précisée</option>
          <option>Fêtes de fin d’année</option><option>Ramadan</option><option>Aïd</option><option>Remerciements clients</option>
          <option>Cadeaux collaborateurs</option><option>Séminaire ou événement</option><option>Autre</option>
        </select>
      </Field>
      <label className="flex items-center gap-3 text-sm text-ink">
        <input type="checkbox" name="needs_personalization" className="h-4 w-4 accent-[var(--color-chocolate)]" />
        Je souhaite une personnalisation (ruban à notre logo, carte avec message)
      </label>
      <Field name="message" label="Message" error={e.message}><textarea {...a11y("message", state)} rows={5} className="field" /></Field>
    </Shell>
  );
}

export function ContactForm({ token, stores, defaults }: {
  token: string; stores: { slug: string; name: string }[]; defaults?: { subject?: string; product?: string; store?: string };
}) {
  const [state, action, pending] = useActionState(submitContact, initial);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(state, ref);
  const e = state.errors ?? {};
  return (
    <Shell state={state} pending={pending} token={token} submit="Envoyer mon message" formRef={ref} action={action}>
      <input type="hidden" name="product_ref" value={defaults?.product ?? ""} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="full_name" label="Nom et prénom" required error={e.full_name}><input {...a11y("full_name", state)} className="field" autoComplete="name" required /></Field>
        <Field name="email" label="E-mail" required error={e.email}><input {...a11y("email", state)} type="email" className="field" autoComplete="email" required /></Field>
        <Field name="phone" label="Téléphone" error={e.phone}><input {...a11y("phone", state)} type="tel" className="field" autoComplete="tel" inputMode="tel" /></Field>
        <Field name="store_slug" label="Boutique concernée" error={e.store_slug}>
          <select {...a11y("store_slug", state)} className="field" defaultValue={defaults?.store ?? ""}>
            <option value="">Indifférent</option>
            {stores.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </select>
        </Field>
      </div>
      <Field name="subject" label="Objet" error={e.subject}><input {...a11y("subject", state)} className="field" defaultValue={defaults?.subject ?? ""} /></Field>
      <Field name="message" label="Message" required error={e.message}><textarea {...a11y("message", state)} rows={6} className="field" required /></Field>
    </Shell>
  );
}
