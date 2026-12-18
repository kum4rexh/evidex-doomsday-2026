import { NextRequest, NextResponse } from "next/server";
import { analyzeAndCrossCheckEvidence } from "@/lib/ai-engine";
import { loadCaseState, saveCaseState, uploadArtifactToS3 } from "@/lib/storage";
import type { SourceType } from "@/lib/types";

interface BatchItemInput {
  title: string;
  sourceType?: SourceType;
  sourceName?: string;
  content?: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { items?: BatchItemInput[] };
    const items = Array.isArray(body.items) ? body.items.slice(0, 10) : [];

    if (items.length === 0) {
      return NextResponse.json(
        { error: "At least one file or evidence item is required for batch analysis." },
        { status: 400 }
      );
    }

    const state = await loadCaseState();
    let totalContradictions = 0;
    let lastAddedId: string | undefined;

    for (const raw of items) {
      const title = raw.title?.trim();
      const content = raw.content?.trim();
      if (!title || (!content && !raw.imageBase64)) continue;

      const sourceType: SourceType = raw.sourceType || (raw.imageBase64 ? "Photo" : "Report");
      const sourceName = raw.sourceName?.trim() || "Batch Field Upload";

      const { newItem, newTimeline, newContradictions } = await analyzeAndCrossCheckEvidence({
        title,
        sourceType,
        sourceName,
        content: content || "Image evidence uploaded in batch for forensic analysis.",
        imageBase64: raw.imageBase64,
        imageMimeType: raw.imageMimeType,
        existingEvidence: state.evidence,
      });

      const s3Key = await uploadArtifactToS3({
        id: newItem.id,
        title: newItem.title,
        content: newItem.content,
        imageBase64: raw.imageBase64,
        imageMimeType: raw.imageMimeType,
      });
      if (s3Key) {
        newItem.s3Key = s3Key;
      }

      state.evidence = [newItem, ...state.evidence];
      state.timeline = [...state.timeline, newTimeline];
      state.contradictions = [...newContradictions, ...state.contradictions];
      totalContradictions += newContradictions.length;
      lastAddedId = newItem.id;
    }

    await saveCaseState(state);

    return NextResponse.json({
      state,
      summary: {
        totalAdded: items.length,
        totalContradictions,
        lastAddedId,
      },
    });
  } catch (err) {
    console.error("POST /api/evidence/batch error:", err);
    return NextResponse.json({ error: "Batch evidence analysis failed" }, { status: 500 });
  }
}
