import type { Metadata, Viewport } from "next";
import { Grenze, Grenze_Gotisch, Kalam } from "next/font/google";
import { SecretGate } from "@/components/admin/SecretGate";
import { CornerControls } from "@/components/ambiance/CornerControls";
import { FxCanvas } from "@/components/ambiance/FxCanvas";
import { Veil } from "@/components/ambiance/Veil";
import { Village } from "@/components/village/Village";
import { GAME } from "@/config/game";
import { assertContent } from "@/lib/catalog-check";
import "./globals.css";

/** Gothique des enseignes du village (titres, noms des cartes). */
const display = Grenze_Gotisch({
  variable: "--ff-gotisch",
  subsets: ["latin"],
  weight: "variable",
});

/** Texte courant, de la même famille. */
const text = Grenze({
  variable: "--ff-grenze",
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
});

/** Écriture au feutre des étiquettes. */
const hand = Kalam({
  variable: "--ff-kalam",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: {
    default: `${GAME.title} ${GAME.titleAccent}`,
    template: `%s · ${GAME.title} ${GAME.titleAccent}`,
  },
  description:
    "Le Secret Santa du village : choisis ta maison, ouvre ta pochette de cartes et découvre à qui tu offres ton cadeau.",
};

export const viewport: Viewport = {
  themeColor: "#262f4c",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  assertContent();
  return (
    <html
      lang="fr"
      className={`${display.variable} ${text.variable} ${hand.variable} antialiased`}
    >
      <body>
        <Village />

        <div className="relative z-10">{children}</div>

        <FxCanvas />
        <Veil />
        <CornerControls />
        <SecretGate />
      </body>
    </html>
  );
}
