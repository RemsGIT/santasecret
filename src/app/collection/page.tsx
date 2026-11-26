import type { Metadata } from "next";
import { CollectionView } from "@/components/collection/CollectionView";

export const metadata: Metadata = {
  title: "La vitrine",
  description: "Toutes les cartes et tous les habitants du Village de Noël.",
};

export default function CollectionPage() {
  return <CollectionView />;
}
