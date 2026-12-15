import Image from "next/image";
import Link from "next/link";

/** Logo officiel extrait du catalogue (aucune recréation). « Tunisie » est une mention discrète séparée. */
export function Logo({ tone = "chocolate", className = "", showCountry = true, priority = false }: {
  tone?: "chocolate" | "white"; className?: string; showCountry?: boolean; priority?: boolean;
}) {
  const src = tone === "white" ? "/brand/logo-jeff-de-bruges-blanc.png" : "/brand/logo-jeff-de-bruges-chocolat.png";
  return (
    <Link href="/" className={`group inline-flex flex-col items-center ${className}`} aria-label="Jeff de Bruges Tunisie — accueil">
      <Image src={src} alt="Jeff de Bruges — Chocolatier Cacaoculteur" width={1485} height={451} priority={priority}
        className="h-auto w-[150px] sm:w-[178px]" sizes="180px" />
      {showCountry && (
        <span className={`mt-1 text-[0.58rem] tracking-[0.42em] uppercase ${tone === "white" ? "text-cream/70" : "text-teal-ink"}`}>
          Tunisie
        </span>
      )}
    </Link>
  );
}
