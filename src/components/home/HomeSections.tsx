import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin, Phone, Gift, PenLine, MessagesSquare, FileText, Ribbon } from "lucide-react";
import { Instagram } from "@/components/site/SocialIcons";
import { ProductCard } from "@/components/site/ProductCard";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { mapsDirections, telHref } from "@/lib/format";
import { theme } from "@/lib/themes";
import type { Collection, HomeSection, InstagramPost, MediaRef, Occasion, ProductCard as P, Store } from "@/lib/types";

const isExternal = (href: string) => /^https?:\/\//.test(href);
function Cta({ href, label, className }: { href: string; label: string; className: string }) {
  if (!href || !label) return null;
  return isExternal(href)
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{label}<span className="sr-only"> (nouvel onglet)</span></a>
    : <Link href={href} className={className}>{label}</Link>;
}

/* ---------------------------------------------------------------- HERO */
export function Hero({ s, secondary }: { s: HomeSection; secondary: MediaRef | null }) {
  return (
    <section aria-labelledby="hero-title" className="grain relative overflow-hidden bg-chocolate text-cream">
      <div className="grid min-h-[min(88svh,860px)] lg:grid-cols-12">
        <div className="relative z-10 flex flex-col justify-center px-[clamp(1.25rem,5vw,5rem)] py-16 lg:col-span-6 lg:py-24">
          {s.eyebrow && <p className="eyebrow animate-fade-up text-turquoise">{s.eyebrow}</p>}
          <h1 id="hero-title" className="title-xl mt-6 max-w-[14ch] animate-fade-up text-cream [animation-delay:.1s]">{s.title}</h1>
          <div className="rule-gold mt-8 animate-fade-up [animation-delay:.2s]" />
          {s.subtitle && <p className="mt-8 max-w-md animate-fade-up text-lg leading-relaxed text-cream/80 [animation-delay:.25s]">{s.subtitle}</p>}
          <div className="mt-10 flex animate-fade-up flex-col gap-3 [animation-delay:.35s] sm:flex-row">
            <Cta href={s.cta_href} label={s.cta_label} className="btn btn-light" />
            <Cta href={s.cta2_href} label={s.cta2_label} className="btn btn-outline text-cream hover:!border-cream hover:!bg-cream hover:!text-chocolate" />
          </div>
        </div>
        <div className="relative min-h-[420px] lg:col-span-6">
          {s.media && (
            <Image src={s.media.url} alt={s.media.alt} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          )}
          <div aria-hidden className="absolute inset-y-0 left-0 hidden w-40 bg-gradient-to-r from-chocolate to-transparent lg:block" />
          {secondary && (
            <div className="absolute -bottom-6 left-1/2 w-[min(78%,520px)] -translate-x-1/2 lg:bottom-8 lg:left-[6%] lg:w-[min(62%,500px)] lg:translate-x-0">
              <div className="relative aspect-[1529/1251] drop-shadow-[0_30px_40px_rgba(0,0,0,.45)]">
                <Image src={secondary.url} alt={secondary.alt} fill sizes="(min-width: 1024px) 34vw, 78vw" className="object-contain" />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- UNIVERS */
export function Universes({ s, collections }: { s: HomeSection; collections: Collection[] }) {
  if (!collections.length) return null;
  return (
    <section aria-labelledby="univers-title" className="container-site py-20 lg:py-28">
      <SectionHeading id="univers-title" eyebrow={s.eyebrow} title={s.title} intro={s.subtitle} />
      <ul className="mt-12 grid auto-rows-[minmax(240px,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:auto-rows-[300px] lg:gap-5">
        {collections.map((c, i) => {
          const th = theme(c.theme);
          const layout = ["lg:col-span-7 lg:row-span-2", "lg:col-span-5", "lg:col-span-5", "lg:col-span-4", "lg:col-span-4", "lg:col-span-4"][i % 6];
          return (
            <Reveal as="li" key={c.id} delay={(i % 3) * 0.08} className={layout}>
              <Link href={`/collections/${c.slug}`} className="img-zoom group relative flex h-full min-h-[240px] overflow-hidden" style={{ backgroundColor: th.bg }}>
                {c.cover && <Image src={c.cover.url} alt="" fill sizes={i === 0 ? "(min-width:1024px) 58vw, 100vw" : "(min-width:1024px) 34vw, 50vw"} className="object-cover" />}
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
                <div className="relative mt-auto w-full p-6 text-cream lg:p-8">
                  <p className="eyebrow text-cream/80">{c.product_count} {c.product_count > 1 ? "créations" : "création"}</p>
                  <h3 className={`mt-2 font-display ${i === 0 ? "text-4xl lg:text-5xl" : "text-2xl lg:text-3xl"}`}>{c.name}</h3>
                  {i === 0 && c.tagline && <p className="mt-3 max-w-md text-cream/85">{c.tagline}</p>}
                  <span className="mt-4 inline-flex items-center gap-2 text-[0.72rem] uppercase tracking-[0.18em]">
                    Découvrir <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
                <span aria-hidden className="absolute left-0 top-0 h-1 w-full origin-left scale-x-0 transition-transform duration-700 group-hover:scale-x-100" style={{ backgroundColor: th.accent }} />
              </Link>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------------------------------------------------------------- SÉLECTION */
export function Selection({ s, products }: { s: HomeSection; products: P[] }) {
  if (!products.length) return null;
  return (
    <section aria-labelledby="selection-title" className="bg-cream py-20 lg:py-28">
      <div className="container-site">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading id="selection-title" eyebrow={s.eyebrow} title={s.title} intro={s.subtitle} />
          <Cta href={s.cta_href} label={s.cta_label} className="btn btn-outline shrink-0 text-chocolate" />
        </div>
        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
          {products.slice(0, 8).map((p, i) => (
            <Reveal as="li" key={p.id} delay={(i % 4) * 0.06}><ProductCard product={p} /></Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- L'ART D'OFFRIR */
export function Occasions({ s, occasions }: { s: HomeSection; occasions: Occasion[] }) {
  if (!occasions.length) return null;
  return (
    <section aria-labelledby="occasions-title" className="overflow-hidden py-20 lg:py-28">
      <div className="container-site grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4 lg:pt-6">
          <SectionHeading id="occasions-title" eyebrow={s.eyebrow} title={s.title} intro={s.subtitle} />
          <Cta href={s.cta_href} label={s.cta_label} className="btn btn-primary mt-8" />
        </div>
        <ul className="-mx-[clamp(1.25rem,4vw,3.5rem)] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[clamp(1.25rem,4vw,3.5rem)] pb-4 lg:col-span-8 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
          {occasions.map((o, i) => (
            <li key={o.id} className={`w-[62vw] max-w-[260px] shrink-0 snap-start sm:w-[40vw] lg:w-auto lg:max-w-none ${i % 2 ? "lg:translate-y-10" : ""}`}>
              <Link href={o.href || `/idees-cadeaux?occasion=${o.slug}`} className="img-zoom group block">
                <div className="relative aspect-[3/4] overflow-hidden bg-cream">
                  {o.media && <Image src={o.media.url} alt="" fill sizes="(min-width:1024px) 16vw, 60vw" className="object-cover" />}
                  <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-chocolate/80 to-transparent" />
                  <p className="absolute bottom-4 left-4 right-4 font-display text-xl text-cream">{o.name}</p>
                </div>
                {o.description && <p className="mt-3 text-sm leading-relaxed text-muted">{o.description}</p>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- COLLECTIONS D'EXCEPTION */
export function Exceptional({ s, collections }: { s: HomeSection; collections: Collection[] }) {
  if (!collections.length) return null;
  return (
    <section aria-labelledby="exception-title" className="bg-espresso py-20 text-cream lg:py-28">
      <div className="container-site">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7"><SectionHeading id="exception-title" eyebrow={s.eyebrow} title={s.title} tone="light" /></div>
          {s.body && <p className="self-end text-lg leading-relaxed text-cream/75 lg:col-span-5">{s.body}</p>}
        </div>
        <ul className="mt-16 space-y-20 lg:space-y-28">
          {collections.map((c, i) => {
            const th = theme(c.theme);
            const flip = i % 2 === 1;
            return (
              <Reveal as="li" key={c.id} className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
                <Link href={`/collections/${c.slug}`} className={`img-zoom relative block overflow-hidden lg:col-span-7 ${flip ? "lg:order-2 lg:col-start-6" : ""}`}>
                  <div className="relative aspect-[4/3] lg:aspect-[16/11]" style={{ backgroundColor: th.bg }}>
                    {c.cover && <Image src={c.cover.url} alt={c.cover.alt} fill sizes="(min-width:1024px) 58vw, 100vw" className="object-cover" />}
                  </div>
                </Link>
                <div className={`lg:col-span-4 ${flip ? "lg:order-1 lg:col-start-1" : "lg:col-start-9"}`}>
                  <p className="font-display text-6xl leading-none" style={{ color: th.accent === "#441003" ? "#5abac3" : th.accent }}>{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="title-md mt-4 text-cream">{c.name}</h3>
                  {c.tagline && <p className="mt-3 font-display text-lg italic text-cream/80">{c.tagline}</p>}
                  <p className="mt-4 line-clamp-4 leading-relaxed text-cream/70">{c.description}</p>
                  <Link href={`/collections/${c.slug}`} className="mt-6 inline-flex items-center gap-2 text-[0.74rem] uppercase tracking-[0.18em] text-turquoise link-underline">
                    {c.product_count > 1 ? `Découvrir les ${c.product_count} pièces` : "Découvrir la pièce"} <ArrowUpRight aria-hidden className="h-4 w-4" />
                  </Link>
                </div>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- CADEAUX D'ENTREPRISE */
export const SERVICES = [
  { icon: Gift, title: "Coffrets cadeaux", text: "Ballotins, boîtes et présentations artisanales pour tous les budgets." },
  { icon: Ribbon, title: "Personnalisation", text: "Nous pouvons personnaliser les rubans à votre logo." },
  { icon: PenLine, title: "Carte", text: "Joignez un message personnalisé à chacun de vos cadeaux." },
  { icon: MessagesSquare, title: "Conseils", text: "Nos équipes sont à votre disposition pour vous conseiller et vous faire découvrir l’univers unique du chocolat." },
  { icon: FileText, title: "Devis et commande", text: "N’hésitez pas à nous demander votre devis personnalisé." },
];

export function Business({ s }: { s: HomeSection }) {
  return (
    <section aria-labelledby="b2b-title" className="relative overflow-hidden bg-cream">
      <div className="grid lg:grid-cols-2">
        <div className="relative min-h-[360px] lg:min-h-[640px]">
          {s.media && <Image src={s.media.url} alt={s.media.alt} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />}
        </div>
        <div className="px-[clamp(1.25rem,5vw,5rem)] py-16 lg:py-24">
          <SectionHeading id="b2b-title" eyebrow={s.eyebrow} title={s.title} intro={s.body} />
          <ul className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {SERVICES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center border border-sand-dark text-teal-ink"><Icon aria-hidden className="h-[18px] w-[18px]" /></span>
                <div><p className="font-display text-lg text-chocolate">{title}</p><p className="mt-1 text-sm leading-relaxed text-muted">{text}</p></div>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Cta href={s.cta_href} label={s.cta_label} className="btn btn-primary" />
            <Link href="/cadeaux-entreprise" className="btn btn-outline text-chocolate">Découvrir l’offre entreprise</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- SAVOIR-FAIRE */
export const COMMITMENTS = [
  "Des ingrédients rigoureusement sélectionnés par nos maîtres chocolatiers.",
  "Une haute teneur en cacao dans notre chocolat de couverture.",
  "Un savoir-faire qui enrichit la tradition d’un zeste d’audace.",
  "Une réalisation de chocolats aux textures légères, pralinées, fondantes ou croustillantes.",
];
export function SavoirFaire({ s }: { s: HomeSection }) {
  return (
    <section aria-labelledby="sf-title" className="container-site grid items-center gap-12 py-20 lg:grid-cols-12 lg:py-28">
      <Reveal className="relative lg:col-span-5">
        <div className="relative aspect-[938/1302] overflow-hidden bg-cream">
          {s.media && <Image src={s.media.url} alt={s.media.alt} fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />}
        </div>
        <p className="absolute -bottom-5 right-4 bg-turquoise px-5 py-3 font-display text-lg italic text-chocolate sm:-right-6">Chocolatier cacaoculteur</p>
      </Reveal>
      <div className="lg:col-span-6 lg:col-start-7">
        <SectionHeading id="sf-title" eyebrow={s.eyebrow} title={s.title} intro={s.body} />
        <ol className="mt-10 space-y-6">
          {COMMITMENTS.map((c, i) => (
            <li key={c} className="flex gap-5 border-t border-sand pt-6">
              <span className="font-display text-2xl text-gold">{String(i + 1).padStart(2, "0")}</span>
              <p className="text-[1.05rem] leading-relaxed text-ink">{c}</p>
            </li>
          ))}
        </ol>
        <Cta href={s.cta_href} label={s.cta_label} className="btn btn-outline mt-10 text-chocolate" />
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- BOUTIQUES */
export function StoresBlock({ s, stores }: { s: HomeSection; stores: Store[] }) {
  if (!stores.length) return null;
  return (
    <section aria-labelledby="stores-title" className="pattern-ballotin">
      <div className="bg-chocolate/[.93]">
        <div className="container-site py-20 lg:py-24">
          <SectionHeading id="stores-title" eyebrow={s.eyebrow} title={s.title} intro={s.subtitle} tone="light" />
          <ul className="mt-12 grid gap-5 md:grid-cols-2">
            {stores.map((st) => (
              <li key={st.id} className="flex flex-col bg-paper p-8 lg:p-10">
                <p className="eyebrow text-teal-ink">{st.city}</p>
                <h3 className="title-md mt-2 text-chocolate">{st.name}</h3>
                <p className="mt-4 flex items-start gap-2 text-ink"><MapPin aria-hidden className="mt-1 h-4 w-4 shrink-0 text-teal-ink" />{st.address}</p>
                <ul className="mt-3 space-y-1">
                  {st.phones.map((p) => (
                    <li key={p}><a href={telHref(p)} className="inline-flex min-h-[40px] items-center gap-2 tabular-nums link-underline"><Phone aria-hidden className="h-4 w-4 text-teal-ink" />{p}</a></li>
                  ))}
                </ul>
                {st.opening_hours && <p className="mt-3 whitespace-pre-line text-sm text-muted">{st.opening_hours}</p>}
                <div className="mt-auto flex flex-col gap-3 pt-8 sm:flex-row">
                  <a href={mapsDirections(st.maps_query || st.address, st.latitude, st.longitude)} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                    Itinéraire<span className="sr-only"> vers {st.name} (nouvel onglet)</span>
                  </a>
                  <a href={telHref(st.phones[0] ?? "")} className="btn btn-outline text-chocolate">Appeler</a>
                </div>
              </li>
            ))}
          </ul>
          <Link href="/boutiques" className="mt-8 inline-flex items-center gap-2 text-[0.74rem] uppercase tracking-[0.18em] text-cream link-underline">Toutes les informations <ArrowRight aria-hidden className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- INSTAGRAM */
export function InstagramBlock({ s, posts }: { s: HomeSection; posts: InstagramPost[] }) {
  if (!posts.length) return null;
  return (
    <section aria-labelledby="insta-title" className="container-site py-20 lg:py-28">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <SectionHeading id="insta-title" eyebrow={s.eyebrow} title={s.title} intro={s.subtitle} />
        {s.cta_href && (
          <a href={s.cta_href} target="_blank" rel="noopener noreferrer" className="btn btn-turquoise shrink-0">
            <Instagram aria-hidden className="h-4 w-4" />{s.cta_label || "Suivez-nous sur Instagram"}<span className="sr-only"> (nouvel onglet)</span>
          </a>
        )}
      </div>
      <ul className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4 lg:gap-4">
        {posts.slice(0, 8).map((p, i) => (
          <li key={p.id} className={i === 0 ? "col-span-2 row-span-2" : ""}>
            <a href={p.permalink || s.cta_href} target="_blank" rel="noopener noreferrer" className="img-zoom group relative block aspect-square overflow-hidden bg-cream">
              <Image src={p.media.url} alt={p.media.alt || p.caption} fill sizes={i === 0 ? "50vw" : "25vw"} className="object-cover" />
              <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-chocolate/0 opacity-0 transition-all duration-500 group-hover:bg-chocolate/40 group-hover:opacity-100">
                <Instagram className="h-7 w-7 text-cream" />
              </span>
              <span className="sr-only">Voir sur Instagram (nouvel onglet)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
