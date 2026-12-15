import Image from "next/image";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import type { MediaRef } from "@/lib/types";

/** En-tête éditorial des pages intérieures. */
export function PageHeader({ eyebrow, title, intro, crumbs, media, bg = "#f7f1e8", dark = false, children }: {
  eyebrow?: string; title: string; intro?: string; crumbs: Crumb[]; media?: MediaRef | null; bg?: string; dark?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <header className="relative overflow-hidden" style={{ backgroundColor: bg }}>
      <div className={`container-site grid gap-10 py-10 lg:py-14 ${media ? "lg:grid-cols-[1.1fr_1fr] lg:items-center" : ""}`}>
        <div className="flex flex-col gap-5">
          <Breadcrumbs items={crumbs} tone={dark ? "light" : "dark"} />
          <div className="flex flex-col gap-4 pt-4 lg:pt-8">
            {eyebrow && <p className={`eyebrow ${dark ? "text-turquoise" : "text-teal-ink"}`}>{eyebrow}</p>}
            <h1 className={`title-xl ${dark ? "text-cream" : "text-chocolate"}`}>{title}</h1>
            {intro && <p className={`prose-jdb max-w-2xl ${dark ? "!text-cream/85" : ""}`}>{intro}</p>}
            {children}
          </div>
        </div>
        {media && (
          <div className="relative aspect-[4/3] w-full overflow-hidden lg:aspect-[5/4]">
            <Image src={media.url} alt={media.alt} fill priority sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
          </div>
        )}
      </div>
    </header>
  );
}
