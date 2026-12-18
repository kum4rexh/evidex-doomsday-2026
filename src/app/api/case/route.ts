import { NextResponse } from "next/server";
import { loadCaseState, resetCaseState } from "@/lib/storage";

export async function GET() {
  try {
    const state = await loadCaseState();
    return NextResponse.json(state);
  } catch (err) {
    console.error("GET /api/case error:", err);
    return NextResponse.json({ error: "Failed to load case state" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const fresh = await resetCaseState();
    return NextResponse.json(fresh);
  } catch (err) {
    console.error("DELETE /api/case error:", err);
    return NextResponse.json({ error: "Failed to reset case state" }, { status: 500 });
  }
}
