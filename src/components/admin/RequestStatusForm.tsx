import { ActionForm, F, Submit } from "./client";
import { input } from "./ui";
import { STATUS_LABELS, type ActionResult } from "@/lib/admin";

export function RequestStatusForm({ action, status, notes }: { action: (p: ActionResult, fd: FormData) => Promise<ActionResult>; status: string; notes: string }) {
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <F label="Statut" name="status"><select className={input} defaultValue={status}>{Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></F>
      <F label="Notes internes" name="internal_notes" hint="Visibles uniquement dans l’administration."><textarea rows={6} className={input} defaultValue={notes} /></F>
      <Submit>Enregistrer</Submit>
    </ActionForm>
  );
}
