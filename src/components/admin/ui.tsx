import Link from "next/link";

export const input = "w-full border border-sand-dark bg-white px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-chocolate focus:outline-none focus-visible:ring-2 focus-visible:ring-teal/40 aria-[invalid=true]:border-[#b4432f]";
export const btn = "inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors";
export const btnPrimary = `${btn} bg-chocolate text-cream hover:bg-ink`;
export const btnGhost = `${btn} border border-sand-dark bg-paper text-chocolate hover:border-chocolate`;

export function PageHead({ title, intro, actions, back }: { title: string; intro?: string; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-8 flex flex-col gap-4 border-b border-sand pb-6 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-2">
        {back && <Link href={back.href} className="text-xs text-teal-ink hover:underline">← {back.label}</Link>}
        <h1 className="font-display text-3xl text-chocolate">{title}</h1>
        {intro && <p className="max-w-3xl text-sm text-muted">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className = "", aside }: { title?: string; children: React.ReactNode; className?: string; aside?: React.ReactNode }) {
  return (
    <section className={`border border-sand bg-white p-5 lg:p-6 ${className}`}>
      {title && <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-display text-lg text-chocolate">{title}</h2>{aside}</div>}
      {children}
    </section>
  );
}

const tones: Record<string, string> = {
  green: "bg-[#e3f2ee] text-[#185c4c]", gray: "bg-sand/60 text-ink", amber: "bg-[#fbf0d9] text-[#7a4b06]", red: "bg-[#fbe4df] text-[#8a2516]", blue: "bg-[#e1f1f2] text-teal-ink",
};
export function Badge({ tone = "gray", children }: { tone?: keyof typeof tones; children: React.ReactNode }) {
  return <span className={`inline-flex items-center px-2 py-0.5 text-[0.7rem] font-medium ${tones[tone]}`}>{children}</span>;
}

export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return <p role={ok ? "status" : "alert"} className={`mb-6 border-l-4 px-4 py-3 text-sm ${ok ? "border-teal bg-[#e7f4f4]" : "border-[#b4432f] bg-[#fbeeea]"}`}>{ok ?? error}</p>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="border border-dashed border-sand-dark bg-white px-6 py-12 text-center text-sm text-muted">{children}</div>;
}

export const dateFr = (d: Date | string | null) =>
  d ? new Date(d).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Tunis" }) : "—";
