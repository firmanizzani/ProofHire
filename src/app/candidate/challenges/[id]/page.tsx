import { Suspense } from "react";
import { CandidateChallengesView } from "@/components/candidate/CandidateChallengesView";

async function ChallengeDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CandidateChallengesView initialChallengeId={id} singleMode />;
}

export default function CandidateChallengeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-sky text-sm font-semibold text-ink">
          Memuat detail tantangan...
        </div>
      }
    >
      <ChallengeDetailContent params={params} />
    </Suspense>
  );
}
