import Link from "next/link";
import { HOUSE_LOOKS, HouseArt } from "@/components/village/House";

export default function NotFound() {
  const look = HOUSE_LOOKS[5] ?? HOUSE_LOOKS[0];
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 pt-16">
      <div className="sheet flex w-[min(94vw,32rem)] flex-col items-center gap-4 px-8 pt-8 pb-10 text-center">
        {look && <HouseArt look={look} base={false} className="-mt-28 w-32" />}
        <p className="kicker text-ink-red">Erreur 404</p>
        <h1 className="font-display text-6xl leading-[0.9] font-bold">
          Cette rue n'existe pas
        </h1>
        <p className="text-ink-soft">
          Même le facteur du village ne la trouve pas. Peut-être une maison
          ensevelie sous la neige…
        </p>
        <Link href="/" className="btn-primary mt-2">
          Retour au village
        </Link>
      </div>
    </main>
  );
}
