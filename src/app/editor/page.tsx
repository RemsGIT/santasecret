import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { EditorApp } from "@/components/editor/EditorApp";
import { readCatalogFile } from "@/lib/cards-fs";

export const metadata: Metadata = {
  title: "Atelier",
  robots: { index: false, follow: false },
};

async function EditorLoader() {
  await connection();
  const cards = await readCatalogFile();
  return <EditorApp initialCards={cards} />;
}

export default function EditorPage() {
  // L'atelier écrit dans le dépôt : il n'existe qu'en développement.
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense
      fallback={
        <p className="grid min-h-dvh place-items-center kicker text-snow-dim">
          Ouverture de l'atelier…
        </p>
      }
    >
      <EditorLoader />
    </Suspense>
  );
}
