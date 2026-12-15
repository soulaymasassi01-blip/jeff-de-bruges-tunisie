import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = { title: "Administration — Jeff de Bruges Tunisie", robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center bg-chocolate px-4 py-12">
      <div className="w-full max-w-md bg-paper p-8 sm:p-10">
        <Image src="/brand/logo-jeff-de-bruges-chocolat.png" alt="Jeff de Bruges" width={200} height={61} className="mx-auto h-auto w-44" priority />
        <p className="mt-2 text-center text-[0.65rem] uppercase tracking-[0.3em] text-teal-ink">Tunisie · Administration</p>
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}
