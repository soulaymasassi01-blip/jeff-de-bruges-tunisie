/**
 * Apparition au défilement en CSS pur (animation-timeline: view()).
 * Le contenu est TOUJOURS visible dans le HTML rendu côté serveur : si le navigateur ne gère pas
 * les animations liées au défilement, ou si l'utilisateur préfère réduire les animations, rien n'est masqué.
 */
export function Reveal({ children, delay = 0, className = "", as: Tag = "div" }: {
  children: React.ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section";
}) {
  return <Tag className={`reveal ${className}`} style={delay ? ({ "--reveal-delay": `${Math.round(delay * 100)}%` } as React.CSSProperties) : undefined}>{children}</Tag>;
}
