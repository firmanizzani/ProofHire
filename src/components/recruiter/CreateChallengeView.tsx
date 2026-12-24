"use client";

import React, { useState } from "react";
import { ChallengeForm } from "@/components/recruiter/ChallengeForm";
import { RecruiterChallengeList } from "@/components/recruiter/RecruiterChallengeList";

export function CreateChallengeView() {
  const [formVersion, setFormVersion] = useState(0);
  const [listVersion, setListVersion] = useState(0);

  return (
    <div
      data-surface="soft"
      className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,780px)_minmax(0,1fr)]"
    >
      <ChallengeForm
        key={formVersion}
        onSaved={() => setListVersion((value) => value + 1)}
        onReset={() => setFormVersion((value) => value + 1)}
      />
      <RecruiterChallengeList refreshKey={listVersion} />
    </div>
  );
}
