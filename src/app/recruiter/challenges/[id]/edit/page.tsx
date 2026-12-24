import { Suspense } from "react";
import { EditChallengeView } from "@/components/recruiter/EditChallengeView";

export const instant = false;

async function EditChallengeContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditChallengeView key={id} challengeId={id} />;
}

export default function EditChallengePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted">Memuat tantangan…</p>}
    >
      <EditChallengeContent params={params} />
    </Suspense>
  );
}
