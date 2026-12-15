/** Rendu sûr d’un texte légal saisi dans l’administration (pas de HTML) : les lignes en MAJUSCULES deviennent des titres. */
export function LegalText({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      {blocks.map((b, i) => {
        const [first, ...rest] = b.split("\n");
        const isHeading = first.length < 90 && first === first.toUpperCase() && /[A-ZÀ-Ý]/.test(first);
        return (
          <div key={i} className="flex flex-col gap-2">
            {isHeading && <h2 className="pt-4 font-display text-xl text-chocolate">{first.charAt(0) + first.slice(1).toLowerCase()}</h2>}
            {(isHeading ? rest : [first, ...rest]).length > 0 && (
              <p className="whitespace-pre-line leading-relaxed text-ink/90">{(isHeading ? rest : [first, ...rest]).join("\n")}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
