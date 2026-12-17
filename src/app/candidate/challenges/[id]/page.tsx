import { Suspense } from "react";

async function ChallengeDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <h1>Challenge {id}</h1>;
}

export default function CandidateChallengeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main>
      <Suspense fallback={<p>Loading challenge...</p>}>
        <ChallengeDetailContent params={params} />
      </Suspense>
    </main>
  );
}
