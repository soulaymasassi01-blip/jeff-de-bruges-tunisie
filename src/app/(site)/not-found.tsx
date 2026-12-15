import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-site flex min-h-[55vh] flex-col items-start justify-center gap-5 py-20">
      <p className="eyebrow text-teal-ink">Erreur 404</p>
      <h1 className="title-xl text-chocolate">Cette page s’est fait croquer.</h1>
      <p className="prose-jdb max-w-xl">La page demandée n’existe pas ou plus. Poursuivez la visite depuis le catalogue ou l’accueil.</p>
      <div className="flex flex-wrap gap-3"><Link href="/catalogue" className="btn btn-primary">Voir le catalogue</Link><Link href="/" className="btn btn-outline text-chocolate">Retour à l’accueil</Link></div>
    </section>
  );
}
