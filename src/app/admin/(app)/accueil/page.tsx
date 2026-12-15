import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, Plus } from "lucide-react";
import { Badge, btnGhost, Card, dateFr, Empty, Flash, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { mediaUrl } from "@/lib/storage";
import { toggleSection } from "../../actions/content";

export const metadata = { title: "Page d’accueil" };
const OK: Record<string, string> = { section: "Visibilité mise à jour.", bandeau: "Bandeau créé.", occasion: "Occasion créée.", instagram: "Visuel ajouté.", supprime: "Élément supprimé." };
type M = { storage: string; path: string } | null;

export default async function HomeAdmin({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireUser();
  const { ok } = await searchParams;
  const [sections, banners, occasions, posts] = await Promise.all([
    sql<{ key: string; label: string; title: string; is_visible: boolean; sort_order: number; updated_at: Date }[]>`select key, label, title, is_visible, sort_order, updated_at from homepage_sections order by sort_order`,
    sql<{ id: string; text: string; is_active: boolean; starts_at: Date | null; ends_at: Date | null }[]>`select id, text, is_active, starts_at, ends_at from banners order by sort_order, created_at`,
    sql<{ id: string; name: string; href: string; is_published: boolean; media: M }[]>`select o.id, o.name, o.href, o.is_published, case when m.id is null then null else json_build_object('storage', m.storage, 'path', m.path) end as media from occasions o left join media m on m.id = o.media_id order by o.sort_order, o.name`,
    sql<{ id: string; caption: string; is_published: boolean; media: M }[]>`select i.id, i.caption, i.is_published, json_build_object('storage', m.storage, 'path', m.path) as media from instagram_posts i join media m on m.id = i.media_id order by i.sort_order`,
  ]);
  const now = new Date();
  const live = (b: (typeof banners)[number]) => b.is_active && (!b.starts_at || b.starts_at <= now) && (!b.ends_at || b.ends_at > now);
  return (
    <>
      <PageHead title="Page d’accueil" intro="Modifiez les textes, images et sélections de chaque bloc, leur ordre et leur visibilité. Les changements sont visibles sur le site en quelques secondes."
        actions={<a href="/" target="_blank" rel="noopener" className={btnGhost}>Voir le site</a>} />
      <Flash ok={ok ? OK[ok] : undefined} />
      <Card title="Sections, dans l’ordre d’affichage" className="mb-6">
        <ul className="divide-y divide-sand">
          {sections.map((s) => (
            <li key={s.key} className="flex flex-wrap items-center gap-3 py-3">
              <span className="w-8 text-xs text-muted tabular-nums">{s.sort_order}</span>
              <Link href={`/admin/accueil/sections/${s.key}`} className="min-w-0 flex-1">
                <span className="block font-medium text-chocolate hover:underline">{s.label}</span>
                <span className="block truncate text-xs text-muted">{s.title || "—"} · modifié {dateFr(s.updated_at)}</span>
              </Link>
              {s.is_visible ? <Badge tone="green">Visible</Badge> : <Badge>Masquée</Badge>}
              <form action={toggleSection}><input type="hidden" name="key" value={s.key} />
                <button className="inline-flex items-center gap-1.5 text-sm text-chocolate hover:underline">{s.is_visible ? <><EyeOff aria-hidden className="h-4 w-4" />Masquer</> : <><Eye aria-hidden className="h-4 w-4" />Afficher</>}<span className="sr-only"> « {s.label} »</span></button>
              </form>
              <Link href={`/admin/accueil/sections/${s.key}`} className="text-sm text-teal-ink hover:underline">Modifier<span className="sr-only"> « {s.label} »</span></Link>
            </li>
          ))}
        </ul>
      </Card>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Bandeau d’annonce (haut de page)" aside={<Link href="/admin/accueil/bandeaux/nouveau" className="inline-flex items-center gap-1 text-sm text-teal-ink hover:underline"><Plus aria-hidden className="h-4 w-4" />Ajouter</Link>}>
          {!banners.length ? <Empty>Aucun bandeau : la barre d’annonce n’est pas affichée.</Empty> : (
            <ul className="divide-y divide-sand">{banners.map((b) => (
              <li key={b.id} className="flex items-center gap-3 py-2.5 text-sm">
                <Link href={`/admin/accueil/bandeaux/${b.id}`} className="min-w-0 flex-1 truncate hover:underline">{b.text}</Link>
                {live(b) ? <Badge tone="green">En ligne</Badge> : b.is_active ? <Badge tone="amber">Programmé / expiré</Badge> : <Badge>Inactif</Badge>}
              </li>))}</ul>
          )}
        </Card>
        <Card title="Occasions (« L’art d’offrir »)" aside={<Link href="/admin/accueil/occasions/nouveau" className="inline-flex items-center gap-1 text-sm text-teal-ink hover:underline"><Plus aria-hidden className="h-4 w-4" />Ajouter</Link>}>
          <div id="occasions" />
          {!occasions.length ? <Empty>Aucune occasion.</Empty> : (
            <ul className="divide-y divide-sand">{occasions.map((o) => (
              <li key={o.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="relative h-10 w-10 shrink-0 overflow-hidden bg-cream">{o.media && <Image src={mediaUrl(o.media)} alt="" fill sizes="40px" className="object-cover" />}</span>
                <Link href={`/admin/accueil/occasions/${o.id}`} className="min-w-0 flex-1 truncate hover:underline">{o.name}</Link>
                {o.is_published ? <Badge tone="green">Publiée</Badge> : <Badge>Masquée</Badge>}
              </li>))}</ul>
          )}
        </Card>
      </div>
      <Card title="Galerie Instagram" className="mt-6" aside={<Link href="/admin/accueil/instagram/nouveau" className="inline-flex items-center gap-1 text-sm text-teal-ink hover:underline"><Plus aria-hidden className="h-4 w-4" />Ajouter un visuel</Link>}>
        <div id="instagram" />
        <p className="mb-3 text-xs text-muted">Le site n’est pas connecté à l’API Instagram : choisissez ici les visuels affichés (images dont vous détenez les droits) et, si vous le souhaitez, le lien de la publication correspondante.</p>
        {!posts.length ? <Empty>Aucun visuel : la galerie n’est pas affichée sur le site.</Empty> : (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">{posts.map((p) => (
            <li key={p.id}><Link href={`/admin/accueil/instagram/${p.id}`} className="block">
              <span className={`relative block aspect-square overflow-hidden bg-cream ${p.is_published ? "" : "opacity-50"}`}>{p.media && <Image src={mediaUrl(p.media)} alt={p.caption || "Visuel de la galerie"} fill sizes="140px" className="object-cover" />}</span>
              {!p.is_published && <span className="text-xs text-muted">Masqué</span>}
            </Link></li>))}</ul>
        )}
      </Card>
    </>
  );
}
