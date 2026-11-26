import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BoosterScreen } from "@/components/booster/BoosterScreen";
import { getParticipant, PARTICIPANTS } from "@/config/participants";
import { de } from "@/lib/french";

export function generateStaticParams() {
  return PARTICIPANTS.map((p) => ({ participantId: p.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/booster/[participantId]">): Promise<Metadata> {
  const { participantId } = await params;
  const participant = getParticipant(participantId);
  return {
    title: participant ? `Pochette ${de(participant.name)}` : "Pochette",
  };
}

async function BoosterRoute({
  params,
}: {
  params: PageProps<"/booster/[participantId]">["params"];
}) {
  const { participantId } = await params;
  if (!getParticipant(participantId)) notFound();
  return <BoosterScreen giverId={participantId} />;
}

export default function BoosterPage({
  params,
}: PageProps<"/booster/[participantId]">) {
  // Le paramètre d'URL est résolu derrière Suspense : la coquille de la page
  // reste instantanée (Partial Prefetching).
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <BoosterRoute params={params} />
    </Suspense>
  );
}
