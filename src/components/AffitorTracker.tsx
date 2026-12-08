"use client";

import { AffitorProvider } from "@affitor/sdk/react";

/** Loads Affitor's click tracker (stores `affitor_click_id` for ?via= / ?aff= visits). Does nothing until a program ID is set. */
export default function AffitorTracker({ programId }: { programId?: string }) {
  return programId ? <AffitorProvider programId={programId}>{null}</AffitorProvider> : null;
}
