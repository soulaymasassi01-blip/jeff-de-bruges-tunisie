import Link from "next/link";
import { ActionForm, F, Submit } from "@/components/admin/client";
import { input } from "@/components/admin/ui";
import { forgotAction } from "../../actions/auth";

export default function ForgotPage() {
  return (
    <>
      <h1 className="mb-2 font-display text-2xl text-chocolate">Mot de passe oublié</h1>
      <p className="mb-6 text-sm text-muted">Saisissez l’adresse e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe.</p>
      <ActionForm action={forgotAction} className="flex flex-col gap-4">
        <F label="Adresse e-mail" name="email"><input type="email" className={input} autoComplete="email" required /></F>
        <Submit className="w-full">Envoyer le lien</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-sm"><Link href="/admin/connexion" className="text-teal-ink hover:underline">← Retour à la connexion</Link></p>
    </>
  );
}
