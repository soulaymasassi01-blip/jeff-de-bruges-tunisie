"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, MapPin, Menu, Phone, Search, X } from "lucide-react";
import { Logo } from "./Logo";
import { SearchOverlay } from "./SearchOverlay";
import { t } from "@/i18n/fr";

export type NavLink = { label: string; href: string; note?: string };
export type NavGroup = { title: string; links: NavLink[] };
export type NavItem = { label: string; href: string; groups?: NavGroup[]; feature?: { image: string; alt: string; title: string; href: string } };

export function Header({ nav, phone }: { nav: NavItem[]; phone: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setOpen(null); setMobile(false); setSearch(false); }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setMobile(false); } };
    const onClick = (e: MouseEvent) => { if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, []);
  useEffect(() => { document.body.style.overflow = mobile ? "hidden" : ""; }, [mobile]);

  const enter = useCallback((i: number) => { if (closeTimer.current) clearTimeout(closeTimer.current); setOpen(i); }, []);
  const leave = useCallback(() => { closeTimer.current = setTimeout(() => setOpen(null), 160); }, []);
  const active = (href: string) => href !== "/" && pathname.startsWith(href);

  return (
    <>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-chocolate focus:px-4 focus:py-3 focus:text-cream">
        {t.nav.skip}
      </a>
      <header className={`sticky top-0 z-50 border-b transition-[background-color,box-shadow,border-color] duration-500 ${scrolled ? "border-sand bg-paper/95 shadow-[0_8px_30px_-18px_rgba(68,16,3,.35)] backdrop-blur-md" : "border-transparent bg-paper"}`}>
        {/* Ligne 1 : actions + logo */}
        <div className={`container-site grid grid-cols-[1fr_auto_1fr] items-center transition-[padding] duration-500 ${scrolled ? "py-2 lg:py-2.5" : "py-3 lg:py-5"}`}>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setMobile(true)} className="-ml-2 inline-flex h-11 w-11 items-center justify-center lg:hidden" aria-label={t.nav.menu} aria-expanded={mobile} aria-controls="menu-mobile">
              <Menu aria-hidden className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => setSearch(true)} className="inline-flex h-11 items-center gap-2 px-2 text-[0.72rem] uppercase tracking-[0.16em] text-ink hover:text-teal-ink" aria-label={t.nav.search}>
              <Search aria-hidden className="h-[18px] w-[18px]" /><span className="hidden lg:inline">{t.nav.search}</span>
            </button>
          </div>
          <div className={`transition-transform duration-500 ${scrolled ? "lg:scale-[.82]" : ""}`}><Logo priority /></div>
          <div className="flex items-center justify-end gap-1 sm:gap-3">
            <Link href="/boutiques" className="hidden h-11 items-center gap-2 px-2 text-[0.72rem] uppercase tracking-[0.16em] hover:text-teal-ink md:inline-flex">
              <MapPin aria-hidden className="h-[18px] w-[18px]" />{t.nav.stores}
            </Link>
            <a href={`tel:${phone.replace(/\s/g, "")}`} className="inline-flex h-11 w-11 items-center justify-center md:hidden" aria-label={`Appeler le ${phone}`}>
              <Phone aria-hidden className="h-[18px] w-[18px]" />
            </a>
            <Link href="/contact" className="btn btn-primary hidden !min-h-[42px] !px-5 sm:inline-flex">{t.nav.contact}</Link>
          </div>
        </div>

        {/* Ligne 2 : navigation principale (bureau) */}
        <nav ref={navRef} aria-label="Navigation principale" className="relative hidden border-t border-sand/70 lg:block">
          <ul className="container-site flex items-center justify-center gap-1 xl:gap-4">
            {nav.map((item, i) => (
              <li key={item.href} onMouseEnter={() => item.groups && enter(i)} onMouseLeave={() => item.groups && leave()}>
                {item.groups ? (
                  <button type="button" aria-expanded={open === i} aria-controls={`panel-${i}`} onClick={() => setOpen(open === i ? null : i)}
                    className={`flex h-12 items-center gap-1.5 px-3 text-[0.74rem] uppercase tracking-[0.16em] transition-colors hover:text-teal-ink ${active(item.href) || open === i ? "text-teal-ink" : ""}`}>
                    {item.label}<ChevronDown aria-hidden className={`h-3.5 w-3.5 transition-transform duration-300 ${open === i ? "rotate-180" : ""}`} />
                  </button>
                ) : (
                  <Link href={item.href} aria-current={active(item.href) ? "page" : undefined}
                    className={`flex h-12 items-center px-3 text-[0.74rem] uppercase tracking-[0.16em] transition-colors hover:text-teal-ink ${active(item.href) ? "text-teal-ink" : ""}`}>
                    {item.label}
                  </Link>
                )}
                {item.groups && (
                  <div id={`panel-${i}`} hidden={open !== i}
                    className="absolute inset-x-0 top-full border-y border-sand bg-paper shadow-[0_30px_60px_-30px_rgba(68,16,3,.35)]">
                    <div className="container-site grid grid-cols-12 gap-10 py-10">
                      <div className="col-span-8 grid grid-cols-3 gap-8">
                        {item.groups.map((g) => (
                          <div key={g.title}>
                            <p className="eyebrow mb-4 text-teal-ink">{g.title}</p>
                            <ul className="space-y-2.5">
                              {g.links.map((l) => (
                                <li key={l.href}>
                                  <Link href={l.href} className="font-display text-[1.1rem] text-chocolate link-underline hover:text-teal-ink">{l.label}</Link>
                                  {l.note && <span className="ml-2 text-xs text-muted">{l.note}</span>}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                      {item.feature && (
                        <Link href={item.feature.href} className="img-zoom group col-span-4 block">
                          <div className="relative aspect-[16/10] overflow-hidden bg-cream">
                            <Image src={item.feature.image} alt={item.feature.alt} fill sizes="30vw" className="object-cover" />
                          </div>
                          <p className="mt-3 font-display text-lg text-chocolate group-hover:text-teal-ink">{item.feature.title} →</p>
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* Menu mobile */}
      <div id="menu-mobile" role="dialog" aria-modal="true" aria-label="Menu" hidden={!mobile} className="fixed inset-0 z-[60] lg:hidden">
        <div className="absolute inset-0 bg-chocolate/50" onClick={() => setMobile(false)} aria-hidden />
        <div className="absolute inset-y-0 left-0 flex w-[min(92vw,420px)] flex-col overflow-y-auto bg-paper animate-fade-up">
          <div className="flex items-center justify-between border-b border-sand px-5 py-3">
            <Logo showCountry />
            <button type="button" onClick={() => setMobile(false)} className="inline-flex h-11 w-11 items-center justify-center" aria-label={t.nav.close} autoFocus>
              <X aria-hidden className="h-5 w-5" />
            </button>
          </div>
          <ul className="flex-1 divide-y divide-sand/70 px-5">
            {nav.map((item) => (
              <li key={item.href}>
                {item.groups ? (
                  <details className="group py-1">
                    <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between font-display text-xl text-chocolate">
                      {item.label}<ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="space-y-5 pb-5 pl-1">
                      <Link href={item.href} className="block text-sm font-medium text-teal-ink">Tout voir</Link>
                      {item.groups.map((g) => (
                        <div key={g.title}>
                          <p className="eyebrow mb-2 text-muted">{g.title}</p>
                          <ul className="space-y-1">
                            {g.links.map((l) => (
                              <li key={l.href}><Link href={l.href} className="flex min-h-[40px] items-center text-[1rem]">{l.label}</Link></li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </details>
                ) : (
                  <Link href={item.href} className="flex min-h-[56px] items-center font-display text-xl text-chocolate">{item.label}</Link>
                )}
              </li>
            ))}
            <li><Link href="/boutiques" className="flex min-h-[56px] items-center font-display text-xl text-chocolate">{t.nav.stores}</Link></li>
          </ul>
          <div className="grid gap-3 border-t border-sand bg-cream p-5">
            <Link href="/contact" className="btn btn-primary w-full">{t.nav.contact}</Link>
            <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn btn-outline w-full text-chocolate"><Phone aria-hidden className="h-4 w-4" />{phone}</a>
          </div>
        </div>
      </div>

      <SearchOverlay open={search} onClose={() => setSearch(false)} />
    </>
  );
}
