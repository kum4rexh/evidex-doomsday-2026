import { NextResponse } from "next/server";
import { analyzeAndCrossCheckEvidence } from "@/lib/ai-engine";
import { MISLEADING_DEMO_PAYLOAD } from "@/lib/sample-data";
import { loadCaseState, saveCaseState, uploadArtifactToS3 } from "@/lib/storage";

export async function POST() {
  try {
    const state = await loadCaseState();

    const existingDemo = state.evidence.find(
      (e) => e.title === MISLEADING_DEMO_PAYLOAD.title
    );
    if (existingDemo) {
      return NextResponse.json({
        state,
        added: {
          evidence: existingDemo,
          contradictionsFound: state.contradictions.filter(
            (c) => c.claimB.sourceId === existingDemo.id
          ).length,
          usedBedrock: false,
          alreadyInjected: true,
        },
      });
    }

    const { newItem, newTimeline, newContradictions, usedBedrock } =
      await analyzeAndCrossCheckEvidence({
        ...MISLEADING_DEMO_PAYLOAD,
        existingEvidence: state.evidence,
      });

    const s3Key = await uploadArtifactToS3({
      id: newItem.id,
      title: newItem.title,
      content: newItem.content,
    });
    if (s3Key) {
      newItem.s3Key = s3Key;
    }

    state.evidence = [newItem, ...state.evidence];
    state.timeline = [...state.timeline, newTimeline];
    state.contradictions = [...newContradictions, ...state.contradictions];

    await saveCaseState(state);

    return NextResponse.json({
      state,
      added: {
        evidence: newItem,
        contradictionsFound: newContradictions.length,
        usedBedrock,
      },
    });
  } catch (err) {
    console.error("POST /api/inject-misleading error:", err);
    return NextResponse.json({ error: "Failed to inject misleading report" }, { status: 500 });
  }
}
