import { NextRequest, NextResponse } from "next/server";
import { answerForensicQuestion } from "@/lib/ai-engine";
import { loadCaseState } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { question?: string };
    const question = body.question?.trim();
    if (!question) {
      return NextResponse.json({ error: "Question is required." }, { status: 400 });
    }

    const state = await loadCaseState();
    const result = await answerForensicQuestion({
      question,
      evidence: state.evidence,
      contradictions: state.contradictions,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/ask error:", err);
    return NextResponse.json({ error: "Failed to answer forensic question" }, { status: 500 });
  }
}
