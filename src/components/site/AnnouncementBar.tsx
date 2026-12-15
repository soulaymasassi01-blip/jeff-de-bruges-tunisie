import Link from "next/link";
import type { Banner } from "@/lib/types";

export function AnnouncementBar({ banners }: { banners: Banner[] }) {
  const b = banners[0];
  if (!b) return null;
  return (
    <div className="bg-chocolate text-cream">
      <p className="container-site flex min-h-[38px] flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 text-center text-[0.78rem] tracking-[0.04em]">
        <span>{b.text}</span>
        {b.link_href && b.link_label && (
          <Link href={b.link_href} className="link-underline text-turquoise">{b.link_label}</Link>
        )}
      </p>
    </div>
  );
}
