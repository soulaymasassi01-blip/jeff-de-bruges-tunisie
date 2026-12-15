import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, btnPrimary, Card, Flash, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export const metadata = { title: "Boutiques" };

export default async function Stores({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireUser();
  const { ok } = await searchParams;
  const rows = await sql<{ id: string; name: string; address: string; city: string; phones: string[]; opening_hours: string; location_verified: boolean; is_published: boolean }[]>`
    select id, name, address, city, phones, opening_hours, location_verified, is_published from stores order by sort_order, name`;
  return (
    <>
      <PageHead title="Boutiques" intro="Adresses, téléphones, horaires et carte. Ne renseignez les horaires et la position GPS qu’une fois vérifiés sur place."
        actions={<Link href="/admin/boutiques/nouveau" className={btnPrimary}><Plus aria-hidden className="h-4 w-4" />Ajouter une boutique</Link>} />
      <Flash ok={ok === "supprime" ? "Boutique supprimée." : undefined} />
      <div className="grid gap-4 md:grid-cols-2">
        {rows.map((s) => (
          <Card key={s.id}>
            <Link href={`/admin/boutiques/${s.id}`} className="font-serif text-xl text-chocolate hover:underline">{s.name}</Link>
            <p className="mt-1 text-sm">{s.address}{s.city ? `, ${s.city}` : ""}</p>
            <p className="text-sm text-muted">{s.phones.join(" · ") || "Aucun téléphone"}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {s.is_published ? <Badge tone="green">Publiée</Badge> : <Badge>Masquée</Badge>}
              {s.opening_hours ? <Badge tone="green">Horaires renseignés</Badge> : <Badge tone="amber">Horaires à renseigner</Badge>}
              {s.location_verified ? <Badge tone="green">Carte affichée</Badge> : <Badge tone="amber">Emplacement à vérifier</Badge>}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
