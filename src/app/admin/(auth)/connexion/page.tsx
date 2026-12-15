import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, F, Submit } from "@/components/admin/client";
import { input } from "@/components/admin/ui";
import { getCurrentUser } from "@/lib/auth";
import { loginAction } from "../../actions/auth";

type Props = { searchParams: Promise<{ suite?: string; ok?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  if (await getCurrentUser()) redirect("/admin");
  const { suite, ok } = await searchParams;
  return (
    <>
      <h1 className="mb-6 font-display text-2xl text-chocolate">Connexion</h1>
      {ok === "mdp" && <p role="status" className="mb-5 border-l-4 border-teal bg-[#e7f4f4] px-4 py-3 text-sm">Mot de passe modifié. Vous pouvez vous connecter.</p>}
      <ActionForm action={loginAction} className="flex flex-col gap-4">
        <input type="hidden" name="suite" value={suite ?? ""} />
        <F label="Adresse e-mail" name="email"><input type="email" className={input} autoComplete="username" required autoFocus /></F>
        <F label="Mot de passe" name="password"><input type="password" className={input} autoComplete="current-password" required /></F>
        <Submit className="mt-2 w-full">Se connecter</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-sm"><Link href="/admin/mot-de-passe-oublie" className="text-teal-ink hover:underline">Mot de passe oublié ?</Link></p>
      <p className="mt-2 text-center text-xs"><Link href="/" className="text-muted hover:underline">← Retour au site</Link></p>
    </>
  );
}
