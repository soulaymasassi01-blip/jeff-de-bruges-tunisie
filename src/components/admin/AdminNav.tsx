"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpen, ClipboardList, ExternalLink, FileSpreadsheet, FolderTree, Home, Images, Inbox, LayoutDashboard, LogOut, Menu,
  Package, Settings, Store, Users, X, History, Layers,
} from "lucide-react";
import { logoutAction } from "@/app/admin/actions/auth";
import type { CurrentUser } from "@/lib/auth";

const groups = [
  { title: "", links: [{ href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, exact: true }] },
  { title: "Catalogue", links: [
    { href: "/admin/produits", label: "Produits", icon: Package },
    { href: "/admin/categories", label: "Catégories", icon: FolderTree },
    { href: "/admin/collections", label: "Collections", icon: Layers },
    { href: "/admin/chocolats", label: "Guide des chocolats", icon: BookOpen },
    { href: "/admin/medias", label: "Médiathèque", icon: Images },
  ] },
  { title: "Site", links: [
    { href: "/admin/accueil", label: "Page d’accueil", icon: Home },
    { href: "/admin/boutiques", label: "Boutiques", icon: Store },
  ] },
  { title: "Relation client", links: [{ href: "/admin/demandes", label: "Demandes", icon: Inbox, badge: true }] },
  { title: "Outils", links: [
    { href: "/admin/import-export", label: "Import / export", icon: FileSpreadsheet },
    { href: "/admin/rapport", label: "Rapport des données", icon: ClipboardList },
    { href: "/admin/journal", label: "Journal", icon: History },
  ] },
  { title: "Administration", admin: true, links: [
    { href: "/admin/reglages", label: "Réglages", icon: Settings },
    { href: "/admin/utilisateurs", label: "Utilisateurs", icon: Users },
  ] },
];

export function AdminNav({ user, newRequests }: { user: CurrentUser; newRequests: number }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const nav = (
    <nav aria-label="Administration" className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
      {groups.filter((g) => !g.admin || user.role === "admin").map((g) => (
        <div key={g.title || "root"}>
          {g.title && <p className="px-3 pb-1.5 text-[0.62rem] uppercase tracking-[0.2em] text-cream/50">{g.title}</p>}
          <ul className="flex flex-col gap-0.5">
            {g.links.map((l) => {
              const active = "exact" in l && l.exact ? path === l.href : path.startsWith(l.href);
              const Icon = l.icon;
              return (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 px-3 py-2 text-sm transition-colors ${active ? "bg-cream text-chocolate" : "text-cream/85 hover:bg-white/10"}`}>
                    <Icon aria-hidden className="h-4 w-4" />
                    <span className="flex-1">{l.label}</span>
                    {"badge" in l && l.badge && newRequests > 0 && <span className="bg-turquoise px-1.5 text-[0.7rem] font-medium text-ink" aria-label={`${newRequests} nouvelles`}>{newRequests}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
  const footer = (
    <div className="border-t border-white/10 p-4 text-sm text-cream/85">
      <p className="truncate font-medium text-cream">{user.full_name || user.email}</p>
      <p className="truncate text-xs text-cream/60">{user.role === "admin" ? "Administrateur" : "Éditeur"} · {user.email}</p>
      <div className="mt-3 flex items-center justify-between">
        <a href="/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs hover:underline"><ExternalLink aria-hidden className="h-3.5 w-3.5" /> Voir le site</a>
        <form action={logoutAction}><button className="inline-flex items-center gap-1.5 text-xs hover:underline"><LogOut aria-hidden className="h-3.5 w-3.5" /> Déconnexion</button></form>
      </div>
    </div>
  );
  return (
    <>
      <div className="sticky top-0 z-40 flex items-center justify-between bg-espresso px-4 py-3 lg:hidden">
        <Image src="/brand/logo-jeff-de-bruges-blanc.png" alt="Jeff de Bruges — administration" width={130} height={40} className="h-auto w-28" />
        <button onClick={() => setOpen(true)} className="p-2 text-cream" aria-label="Ouvrir le menu" aria-expanded={open}><Menu aria-hidden className="h-5 w-5" /></button>
      </div>
      <aside className="sticky top-0 hidden h-screen flex-col bg-espresso lg:flex">
        <Link href="/admin" className="block border-b border-white/10 px-6 py-5">
          <Image src="/brand/logo-jeff-de-bruges-blanc.png" alt="Jeff de Bruges — administration" width={170} height={52} className="h-auto w-36" priority />
          <span className="mt-1 block text-[0.6rem] uppercase tracking-[0.3em] text-turquoise">Tunisie · Admin</span>
        </Link>
        {nav}{footer}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu d’administration">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-espresso">
            <div className="flex justify-end p-2"><button onClick={() => setOpen(false)} className="p-2 text-cream" aria-label="Fermer"><X aria-hidden className="h-5 w-5" /></button></div>
            {nav}{footer}
          </div>
        </div>
      )}
    </>
  );
}
