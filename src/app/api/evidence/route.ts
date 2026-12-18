import { NextRequest, NextResponse } from "next/server";
import { analyzeAndCrossCheckEvidence } from "@/lib/ai-engine";
import { loadCaseState, saveCaseState, uploadArtifactToS3 } from "@/lib/storage";
import type { SourceType } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      sourceType?: SourceType;
      sourceName?: string;
      content?: string;
      imageBase64?: string;
      imageMimeType?: string;
    };

    const title = body.title?.trim();
    const content = body.content?.trim();
    const sourceType: SourceType = body.sourceType || "Report";
    const sourceName = body.sourceName?.trim() || "Field Submission";

    if (!title || (!content && !body.imageBase64)) {
      return NextResponse.json(
        { error: "Title and either content or an image are required." },
        { status: 400 }
      );
    }

    const state = await loadCaseState();

    const { newItem, newTimeline, newContradictions, usedBedrock } =
      await analyzeAndCrossCheckEvidence({
        title,
        sourceType,
        sourceName,
        content: content || "Image evidence uploaded for forensic analysis.",
        imageBase64: body.imageBase64,
        imageMimeType: body.imageMimeType,
        existingEvidence: state.evidence,
      });

    const s3Key = await uploadArtifactToS3({
      id: newItem.id,
      title: newItem.title,
      content: newItem.content,
      imageBase64: body.imageBase64,
      imageMimeType: body.imageMimeType,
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
    console.error("POST /api/evidence error:", err);
    return NextResponse.json({ error: "Failed to analyze evidence" }, { status: 500 });
  }
}
