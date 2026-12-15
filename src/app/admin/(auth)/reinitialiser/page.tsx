import Link from "next/link";
import { ActionForm, F, Submit } from "@/components/admin/client";
import { input } from "@/components/admin/ui";
import { resetAction } from "../../actions/auth";

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ jeton?: string }> }) {
  const { jeton } = await searchParams;
  if (!jeton) return <p className="text-sm">Lien incomplet. <Link href="/admin/mot-de-passe-oublie" className="text-teal-ink underline">Refaire une demande</Link></p>;
  return (
    <>
      <h1 className="mb-6 font-display text-2xl text-chocolate">Nouveau mot de passe</h1>
      <ActionForm action={resetAction} className="flex flex-col gap-4">
        <input type="hidden" name="jeton" value={jeton} />
        <F label="Nouveau mot de passe" name="password" hint="12 caractères minimum, avec des lettres et des chiffres."><input type="password" className={input} autoComplete="new-password" required minLength={12} /></F>
        <F label="Confirmer le mot de passe" name="password2"><input type="password" className={input} autoComplete="new-password" required /></F>
        <Submit className="w-full">Enregistrer</Submit>
      </ActionForm>
    </>
  );
}
