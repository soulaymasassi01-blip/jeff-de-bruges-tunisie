"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/lib/admin";
import { btnGhost } from "./ui";

/** Génère un lien de réinitialisation et l'affiche une seule fois, avec un bouton copier. */
export function ResetLinkButton({ action }: { action: () => Promise<ActionResult> }) {
  const [state, run, pending] = useActionState(action, { ok: false, message: "" });
  const link = state.ok ? state.message.match(/https?:\/\/\S+/)?.[0] : undefined;
  return (
    <form action={run} className="flex flex-col gap-2">
      <button className={btnGhost} disabled={pending}>{pending ? "Génération…" : "Générer un lien de réinitialisation"}</button>
      {state.message && <p role="status" className={`text-xs ${state.ok ? "text-ink" : "text-[#9b2c1f]"}`}>{state.message.replace(link ?? "", "").trim()}</p>}
      {link && (
        <div className="flex gap-2">
          <input readOnly value={link} aria-label="Lien de réinitialisation" className="min-w-0 flex-1 border border-sand-dark bg-paper px-2 py-1 text-xs" onFocus={(e) => e.target.select()} />
          <button type="button" className="text-xs text-teal-ink hover:underline" onClick={() => navigator.clipboard?.writeText(link)}>Copier</button>
        </div>
      )}
    </form>
  );
}
