import { ConverseCommand, type ContentBlock } from "@aws-sdk/client-bedrock-runtime";
import { getAwsConfigStatus, getBedrockClient } from "./aws-clients";
import type { Contradiction, EvidenceItem, SourceType, TimelineEvent } from "./types";

interface AnalyzeInput {
  title: string;
  sourceType: SourceType;
  sourceName: string;
  content: string;
  imageBase64?: string;
  imageMimeType?: string;
  existingEvidence: EvidenceItem[];
}

interface AiAnalysisResult {
  extractedClaims: string[];
  entities: string[];
  aiSummary: string;
  credibilityScore: number;
  timelineTime: string;
  timelineLocation: string;
  timelineSeverity: "Critical" | "Warning" | "Info";
  contradictions: Array<{
    title: string;
    severity: "High" | "Medium";
    existingSourceId: string;
    existingQuote: string;
    newQuote: string;
    explanation: string;
    confidence: number;
  }>;
  usedBedrock: boolean;
}

function safeJsonParse<T>(raw: string): T | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace === -1 || lastBrace === -1) return null;
    return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
  } catch {
    return null;
  }
}

function runFallbackAnalysis(input: AnalyzeInput): AiAnalysisResult {
  const text = `${input.title} ${input.content}`.trim();
  const timeMatch = text.match(/\b(\d{1,2}:\d{2}\s*(?:IST|AM|PM)?)\b/i);
  const timelineTime = timeMatch ? timeMatch[1].toUpperCase() : new Date().toTimeString().slice(0, 5) + " IST";

  const sentences = input.content
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);
  const extractedClaims = sentences.slice(0, 4);
  if (extractedClaims.length === 0) {
    extractedClaims.push(input.content.slice(0, 140) || input.title);
  }

  const knownEntities = [
    "Bridge Span B",
    "North Spillway Checkpost",
    "Zone-B Substation",
    "Relief Camp Alpha",
    "Bypass Route B",
    "Rescue Drill Bravo",
    "India",
  ];
  const entities = knownEntities.filter((e) => text.toLowerCase().includes(e.toLowerCase()));
  if (entities.length === 0) entities.push(input.sourceName || "Drill Zone, India");

  const contradictions: AiAnalysisResult["contradictions"] = [];
  const lower = text.toLowerCase();

  for (const existing of input.existingEvidence) {
    const exLower = existing.content.toLowerCase();

    const bridgeSafeClaim =
      lower.includes("bridge") && (lower.includes("intact") || lower.includes("safe") || lower.includes("dry") || lower.includes("open"));
    const bridgeBrokenExisting =
      exLower.includes("bridge") && (exLower.includes("collapsed") || exLower.includes("collapse") || exLower.includes("buckled") || exLower.includes("impassable") || exLower.includes("closed"));

    if (bridgeSafeClaim && bridgeBrokenExisting) {
      contradictions.push({
        title: `Bridge Integrity Conflict (${existing.sourceName} vs ${input.sourceName})`,
        severity: "High",
        existingSourceId: existing.id,
        existingQuote: existing.extractedClaims[0] || existing.content.slice(0, 120),
        newQuote: extractedClaims.find((c) => c.toLowerCase().includes("bridge")) || extractedClaims[0],
        explanation: `New ${input.sourceType.toLowerCase()} claims the bridge is intact/safe, directly contradicting verified evidence from ${existing.sourceName} documenting structural collapse.`,
        confidence: 96,
      });
    }

    const powerRestoredClaim =
      (lower.includes("power") || lower.includes("grid") || lower.includes("substation")) &&
      (lower.includes("restored") || lower.includes("full grid") || lower.includes("cancelled"));
    const powerOutageExisting =
      (exLower.includes("substation") || exLower.includes("camp") || exLower.includes("hospital")) &&
      (exLower.includes("offline") || exLower.includes("outage") || exLower.includes("backup"));

    if (powerRestoredClaim && powerOutageExisting) {
      contradictions.push({
        title: `Power & Hospital Fuel Conflict (${existing.sourceName} vs ${input.sourceName})`,
        severity: "High",
        existingSourceId: existing.id,
        existingQuote: existing.extractedClaims[0] || existing.content.slice(0, 120),
        newQuote: extractedClaims.find((c) => c.toLowerCase().includes("power") || c.toLowerCase().includes("substation")) || extractedClaims[0],
        explanation: `Claims grid power is restored and fuel convoys are cancelled, contradicting ${existing.sourceName} telemetry showing Substation B offline.`,
        confidence: 94,
      });
    }

    const routeOpenClaim =
      (lower.includes("route") || lower.includes("highway") || lower.includes("road") || lower.includes("spillway")) &&
      (lower.includes("clear") || lower.includes("open") || lower.includes("safe") || lower.includes("normal"));
    const routeBlockedExisting =
      (exLower.includes("route") || exLower.includes("highway") || exLower.includes("road") || exLower.includes("spillway")) &&
      (exLower.includes("breach") || exLower.includes("impassable") || exLower.includes("blocked") || exLower.includes("submerged") || exLower.includes("flood"));

    if (routeOpenClaim && routeBlockedExisting && !bridgeSafeClaim) {
      contradictions.push({
        title: `Route & Spillway Status Conflict (${existing.sourceName} vs ${input.sourceName})`,
        severity: "High",
        existingSourceId: existing.id,
        existingQuote: existing.extractedClaims[0] || existing.content.slice(0, 120),
        newQuote: extractedClaims[0],
        explanation: `New ${input.sourceType.toLowerCase()} reports the corridor is open/normal, contradicting ${existing.sourceName} documenting active flooding/breach.`,
        confidence: 91,
      });
    }

    const shelterOpenClaim =
      lower.includes("shelter") && (lower.includes("empty") || lower.includes("plenty") || lower.includes("available"));
    const shelterFullExisting =
      exLower.includes("shelter") && (exLower.includes("full") || exLower.includes("overcrowded") || exLower.includes("capacity reached"));

    if (shelterOpenClaim && shelterFullExisting) {
      contradictions.push({
        title: `Shelter Capacity Conflict (${existing.sourceName} vs ${input.sourceName})`,
        severity: "Medium",
        existingSourceId: existing.id,
        existingQuote: existing.extractedClaims[0] || existing.content.slice(0, 120),
        newQuote: extractedClaims[0],
        explanation: `Shelter availability claim conflicts with ${existing.sourceName} reporting overcrowded/full capacity.`,
        confidence: 88,
      });
    }
  }

  const credibilityScore = contradictions.length > 0 ? 18 : input.sourceType === "Photo" || input.sourceType === "Alert" ? 88 : 76;

  return {
    extractedClaims,
    entities,
    aiSummary:
      contradictions.length > 0
        ? `Flagged ${contradictions.length} high-severity contradiction(s) against existing verified records.`
        : `Ingested ${input.sourceType.toLowerCase()} from ${input.sourceName}; ${extractedClaims.length} factual claim(s) indexed.`,
    credibilityScore,
    timelineTime,
    timelineLocation: entities[0] || "Drill Zone, India",
    timelineSeverity: contradictions.length > 0 ? "Critical" : "Warning",
    contradictions,
    usedBedrock: false,
  };
}

export async function analyzeAndCrossCheckEvidence(input: AnalyzeInput): Promise<{
  newItem: EvidenceItem;
  newTimeline: TimelineEvent;
  newContradictions: Contradiction[];
  usedBedrock: boolean;
}> {
  const status = getAwsConfigStatus();
  let analysis: AiAnalysisResult | null = null;

  if (status.bedrock) {
    try {
      const client = getBedrockClient();
      const existingDigest = input.existingEvidence.map((e) => ({
        id: e.id,
        title: e.title,
        timestamp: e.timestamp,
        sourceName: e.sourceName,
        claims: e.extractedClaims,
        content: e.content.slice(0, 300),
      }));

      const prompt = `You are Evidex, an AI forensic crisis intelligence engine.
Analyze the NEW EVIDENCE below and cross-check it against EXISTING EVIDENCE.
Return ONLY valid JSON matching this exact schema:
{
  "extractedClaims": ["string"],
  "entities": ["string"],
  "aiSummary": "string (1-2 crisp sentences)",
  "credibilityScore": number (0-100),
  "timelineTime": "string (e.g. 16:10 IST)",
  "timelineLocation": "string",
  "timelineSeverity": "Critical" | "Warning" | "Info",
  "contradictions": [
    {
      "title": "string",
      "severity": "High" | "Medium",
      "existingSourceId": "matching id from EXISTING EVIDENCE",
      "existingQuote": "exact short quote from existing evidence",
      "newQuote": "exact short quote from new evidence",
      "explanation": "string explaining the factual conflict",
      "confidence": number (0-100)
    }
  ]
}

NEW EVIDENCE:
Title: ${input.title}
Type: ${input.sourceType}
Source: ${input.sourceName}
Content: ${input.content}

EXISTING EVIDENCE:
${JSON.stringify(existingDigest, null, 2)}`;

      const contentBlocks: ContentBlock[] = [{ text: prompt }];

      if (input.imageBase64) {
        const format = input.imageMimeType?.includes("png")
          ? "png"
          : input.imageMimeType?.includes("webp")
            ? "webp"
            : "jpeg";
        contentBlocks.push({
          image: {
            format,
            source: {
              bytes: Buffer.from(input.imageBase64, "base64"),
            },
          },
        });
      }

      const response = await client.send(
        new ConverseCommand({
          modelId: status.modelId,
          messages: [{ role: "user", content: contentBlocks }],
          inferenceConfig: { maxTokens: 1200, temperature: 0.1 },
        })
      );

      const textOut =
        response.output?.message?.content?.find((b) => "text" in b)?.text || "";
      const parsed = safeJsonParse<Omit<AiAnalysisResult, "usedBedrock">>(textOut);
      if (parsed && Array.isArray(parsed.extractedClaims)) {
        analysis = { ...parsed, usedBedrock: true };
      }
    } catch (err) {
      console.warn("Bedrock analysis fell back to deterministic analyzer:", err);
    }
  }

  if (status.gemini && process.env.GEMINI_API_KEY && !analysis) {
    try {
      const existingDigest = input.existingEvidence.map((e) => ({
        id: e.id,
        title: e.title,
        timestamp: e.timestamp,
        sourceName: e.sourceName,
        claims: e.extractedClaims,
        content: e.content.slice(0, 300),
      }));

      const geminiPrompt = `You are Evidex, an AI forensic crisis intelligence engine.
Analyze the NEW EVIDENCE below and cross-check it against EXISTING EVIDENCE.
Return ONLY valid JSON matching this exact schema:
{
  "extractedClaims": ["string"],
  "entities": ["string"],
  "aiSummary": "string (1-2 crisp sentences)",
  "credibilityScore": number (0-100),
  "timelineTime": "string (e.g. 16:10 IST)",
  "timelineLocation": "string",
  "timelineSeverity": "Critical" | "Warning" | "Info",
  "contradictions": [
    {
      "title": "string",
      "severity": "High" | "Medium",
      "existingSourceId": "matching id from EXISTING EVIDENCE",
      "existingQuote": "exact short quote from existing evidence",
      "newQuote": "exact short quote from new evidence",
      "explanation": "string explaining the factual conflict",
      "confidence": number (0-100)
    }
  ]
}

NEW EVIDENCE:
Title: ${input.title}
Type: ${input.sourceType}
Source: ${input.sourceName}
Content: ${input.content}

EXISTING EVIDENCE:
${JSON.stringify(existingDigest, null, 2)}`;

      const parts: Array<Record<string, unknown>> = [{ text: geminiPrompt }];
      if (input.imageBase64) {
        parts.push({
          inlineData: {
            mimeType: input.imageMimeType || "image/jpeg",
            data: input.imageBase64,
          },
        });
      }

      const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const apiKey = process.env.GEMINI_API_KEY;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const parsed = safeJsonParse<Omit<AiAnalysisResult, "usedBedrock">>(rawText);
        if (parsed && Array.isArray(parsed.extractedClaims)) {
          analysis = { ...parsed, usedBedrock: false };
        }
      }
    } catch (err) {
      console.warn("Gemini AI Studio analysis fell back:", err);
    }
  }

  if (!analysis) {
    analysis = runFallbackAnalysis(input);
  }

  const newId = `ev-${Date.now().toString(36)}`;
  const hasContradictions = analysis.contradictions.length > 0;

  const newItem: EvidenceItem = {
    id: newId,
    title: input.title,
    sourceType: input.sourceType,
    sourceName: input.sourceName,
    timestamp: `2026-12-18 ${analysis.timelineTime}`,
    content: input.content,
    imageBase64: input.imageBase64,
    credibilityScore: Math.max(0, Math.min(100, Math.round(analysis.credibilityScore))),
    status: hasContradictions ? "Contradicted" : analysis.credibilityScore >= 75 ? "Verified" : "Unverified",
    extractedClaims: analysis.extractedClaims,
    entities: analysis.entities,
    aiSummary: analysis.aiSummary,
  };

  const newTimeline: TimelineEvent = {
    id: `tl-${Date.now().toString(36)}`,
    time: analysis.timelineTime,
    location: analysis.timelineLocation,
    summary: analysis.aiSummary,
    sourceId: newId,
    sourceTitle: input.title,
    severity: analysis.timelineSeverity,
    isContradicted: hasContradictions,
  };

  const newContradictions: Contradiction[] = analysis.contradictions
    .map((c, idx) => {
      const existing = input.existingEvidence.find((e) => e.id === c.existingSourceId) || input.existingEvidence[0];
      if (!existing) return null;
      return {
        id: `con-${Date.now().toString(36)}-${idx}`,
        title: c.title,
        severity: c.severity,
        claimA: {
          sourceId: existing.id,
          sourceTitle: existing.title,
          quote: c.existingQuote,
          time: existing.timestamp.replace("2026-12-18 ", "").replace("2026-12-17 ", ""),
        },
        claimB: {
          sourceId: newId,
          sourceTitle: input.title,
          quote: c.newQuote,
          time: analysis.timelineTime,
        },
        explanation: c.explanation,
        confidence: c.confidence,
      } satisfies Contradiction;
    })
    .filter((c): c is Contradiction => c !== null);

  return {
    newItem,
    newTimeline,
    newContradictions,
    usedBedrock: analysis.usedBedrock,
  };
}

export async function answerForensicQuestion(params: {
  question: string;
  evidence: EvidenceItem[];
  contradictions: Contradiction[];
}): Promise<{
  answer: string;
  citations: Array<{ id: string; title: string; credibilityScore: number }>;
  engine: "bedrock" | "gemini" | "forensic-retriever";
}> {
  const status = getAwsConfigStatus();
  const digest = params.evidence.map((e) => ({
    id: e.id,
    title: e.title,
    status: e.status,
    credibilityScore: e.credibilityScore,
    timestamp: e.timestamp,
    content: e.content,
  }));

  const systemPrompt = `You are Evidex, an AI forensic crisis investigator. Answer the user's question concisely in 2-4 sentences using ONLY the provided evidence and contradictions. Always cite exact source titles in brackets like [Field Radio Log #14 — North Spillway] and explicitly warn if a source is Contradicted.

EVIDENCE:
${JSON.stringify(digest, null, 2)}

CONTRADICTIONS:
${JSON.stringify(params.contradictions, null, 2)}

QUESTION: ${params.question}`;

  if (status.bedrock) {
    try {
      const client = getBedrockClient();
      const res = await client.send(
        new ConverseCommand({
          modelId: status.modelId,
          messages: [{ role: "user", content: [{ text: systemPrompt }] }],
          inferenceConfig: { maxTokens: 450, temperature: 0.1 },
        })
      );
      const text = res.output?.message?.content?.find((b) => "text" in b)?.text?.trim();
      if (text) {
        return {
          answer: text,
          citations: params.evidence
            .filter((e) => text.toLowerCase().includes(e.title.toLowerCase().slice(0, 14)))
            .map((e) => ({ id: e.id, title: e.title, credibilityScore: e.credibilityScore })),
          engine: "bedrock",
        };
      }
    } catch (err) {
      console.warn("Bedrock Q&A fell back:", err);
    }
  }

  if (status.gemini && process.env.GEMINI_API_KEY) {
    try {
      const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const apiKey = process.env.GEMINI_API_KEY;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: systemPrompt }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 450 },
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return {
            answer: text,
            citations: params.evidence
              .filter((e) => text.toLowerCase().includes(e.title.toLowerCase().slice(0, 14)))
              .map((e) => ({ id: e.id, title: e.title, credibilityScore: e.credibilityScore })),
            engine: "gemini",
          };
        }
      }
    } catch (err) {
      console.warn("Gemini Q&A fell back:", err);
    }
  }

  // Deterministic multi-document forensic retriever fallback
  const tokens = params.question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["the", "and", "are", "what", "which", "how", "can", "for", "with"].includes(w));

  const ranked = params.evidence
    .map((item) => {
      const hay = `${item.title} ${item.content} ${item.entities.join(" ")}`.toLowerCase();
      const hits = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
      return { item, score: hits + (item.status === "Verified" ? 0.5 : 0) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const top = ranked.map((r) => r.item);
  const verifiedTop = top.filter((i) => i.status === "Verified");
  const conflictTop = top.filter((i) => i.status === "Contradicted");

  let answer = "";
  if (verifiedTop.length > 0) {
    answer += `Based on verified records (${verifiedTop.map((v) => `[${v.title}]`).join(", ")}): ${verifiedTop
      .map((v) => v.extractedClaims[0] || v.aiSummary)
      .join(" ")}`;
  }
  if (conflictTop.length > 0) {
    answer += ` Warning: ${conflictTop.map((c) => `[${c.title}]`).join(", ")} is flagged as CONTRADICTED (${conflictTop[0].credibilityScore}% credibility) and should not be trusted.`;
  }
  if (!answer) {
    answer = `Reviewed ${params.evidence.length} evidence records and ${params.contradictions.length} active contradiction(s). Select any record in the Forensic Inspector for full claim breakdown.`;
  }

  return {
    answer: answer.trim(),
    citations: top.map((e) => ({ id: e.id, title: e.title, credibilityScore: e.credibilityScore })),
    engine: "forensic-retriever",
  };
}
