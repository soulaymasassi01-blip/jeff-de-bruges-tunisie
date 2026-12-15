export function SectionHeading({ eyebrow, title, intro, align = "left", tone = "dark", id }: {
  eyebrow?: string; title: string; intro?: string; align?: "left" | "center"; tone?: "dark" | "light"; id?: string;
}) {
  const c = align === "center" ? "items-center text-center mx-auto" : "items-start";
  return (
    <div className={`flex max-w-3xl flex-col gap-4 ${c}`}>
      {eyebrow && <p className={`eyebrow ${tone === "light" ? "text-turquoise" : "text-teal-ink"}`}>{eyebrow}</p>}
      <h2 id={id} className={`title-lg ${tone === "light" ? "text-cream" : "text-chocolate"}`}>{title}</h2>
      {intro && <p className={`prose-jdb max-w-2xl ${tone === "light" ? "!text-cream/80" : ""}`}>{intro}</p>}
    </div>
  );
}
