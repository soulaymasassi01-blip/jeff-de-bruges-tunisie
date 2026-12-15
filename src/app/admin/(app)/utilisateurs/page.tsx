import { ActionForm, F, Submit } from "@/components/admin/client";
import { Badge, Card, dateFr, input, PageHead } from "@/components/admin/ui";
import { ResetLinkButton } from "@/components/admin/UserForms";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { createUser, resetLink, updateUser } from "../../actions/system";

export const metadata = { title: "Utilisateurs" };

export default async function Users() {
  const me = await requireUser("admin");
  const users = await sql<{ id: string; email: string; full_name: string; role: string; is_active: boolean; last_login_at: Date | null; locked_until: Date | null }[]>`
    select id, email, full_name, role, is_active, last_login_at, locked_until from profiles order by is_active desc, role, full_name`;
  return (
    <>
      <PageHead title="Utilisateurs" intro="Les administrateurs ont accès à tout. Les éditeurs gèrent les produits, contenus, médias et demandes, mais pas les réglages, les comptes, les suppressions définitives ni la mise à jour groupée des prix." />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <ul className="flex flex-col gap-4">
          {users.map((u) => (
            <li key={u.id}>
              <Card>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="font-medium text-chocolate">{u.full_name || u.email}</span><span className="text-sm text-muted">{u.email}</span>
                  <Badge tone={u.role === "admin" ? "blue" : "gray"}>{u.role === "admin" ? "Administrateur" : "Éditeur"}</Badge>
                  {!u.is_active && <Badge tone="red">Désactivé</Badge>}
                  {u.locked_until && u.locked_until > new Date() && <Badge tone="amber">Bloqué après plusieurs échecs</Badge>}
                  {u.id === me.id && <Badge>Vous</Badge>}
                </div>
                <p className="mb-4 text-xs text-muted">Dernière connexion : {u.last_login_at ? dateFr(u.last_login_at) : "jamais"}</p>
                <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                  <ActionForm action={updateUser.bind(null, u.id)} className="grid gap-3 sm:grid-cols-[1fr_160px_auto] sm:items-end">
                    <F label="Nom" name="full_name"><input className={input} defaultValue={u.full_name} /></F>
                    <F label="Rôle" name="role"><select className={input} defaultValue={u.role}><option value="editor">Éditeur</option><option value="admin">Administrateur</option></select></F>
                    <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={u.is_active} className="h-4 w-4" />Actif</label>
                    <div className="sm:col-span-3"><Submit variant="ghost">Enregistrer</Submit></div>
                  </ActionForm>
                  {u.id !== me.id && <div className="md:w-64"><ResetLinkButton action={resetLink.bind(null, u.id)} /></div>}
                </div>
              </Card>
            </li>
          ))}
        </ul>
        <Card title="Ajouter un compte">
          <ActionForm action={createUser} resetOnSuccess className="flex flex-col gap-4">
            <F label="Nom" name="full_name" required><input className={input} required /></F>
            <F label="E-mail" name="email" required><input type="email" className={input} required autoComplete="off" /></F>
            <F label="Rôle" name="role"><select className={input} defaultValue="editor"><option value="editor">Éditeur</option><option value="admin">Administrateur</option></select></F>
            <F label="Mot de passe (facultatif)" name="password" hint="12 caractères minimum, lettres et chiffres. Laissez vide pour générer un lien que la personne utilisera pour choisir son mot de passe."><input type="password" className={input} autoComplete="new-password" /></F>
            <Submit>Créer le compte</Submit>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
