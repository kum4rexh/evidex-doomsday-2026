"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Command,
  Download,
  Flame,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type { CaseState, Contradiction, EvidenceItem, SourceType } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger);

function TypewriterHeadline({
  segments,
  className = "",
}: {
  segments: Array<{ text: string; serif?: boolean; accent?: boolean }>;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const fullText = segments.map((s) => s.text).join("");
  const [visibleCount, setVisibleCount] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setStarted(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    if (visibleCount >= fullText.length) return;
    const t = setTimeout(() => setVisibleCount((c) => c + 1), 22);
    return () => clearTimeout(t);
  }, [started, visibleCount, fullText.length]);

  let cursor = 0;
  return (
    <div ref={ref} className={className}>
      {segments.map((seg, i) => {
        const start = cursor;
        cursor += seg.text.length;
        const shownLen = Math.max(0, Math.min(seg.text.length, visibleCount - start));
        const shown = seg.text.slice(0, shownLen);
        return (
          <span
            key={i}
            className={`${seg.serif ? "font-s font-normal" : "font-g font-extrabold"} ${
              seg.accent ? "text-[#6d84ff]" : ""
            }`}
          >
            {shown}
          </span>
        );
      })}
      <span className="caret-block" />
    </div>
  );
}

export default function ArloMerrenEvidexPage() {
  const [caseState, setCaseState] = useState<CaseState | null>(null);
  const [loading, setLoading] = useState(true);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [preloaderHidden, setPreloaderHidden] = useState(false);
  const [activeLights, setActiveLights] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDarkHeader, setIsDarkHeader] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<SourceType | "All">("All");
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showCmdK, setShowCmdK] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [heroCursor, setHeroCursor] = useState({ x: 50, y: 45, active: false });
  const [heroMono, setHeroMono] = useState(false);
  const [activeTimelineIdx, setActiveTimelineIdx] = useState(0);
  const dragStartXRef = useRef<number | null>(null);
  const timelineStageRef = useRef<HTMLDivElement | null>(null);
  const wheelCooldownRef = useRef<number>(0);
  const footerSigRef = useRef<SVGPathElement | null>(null);
  const [askQuery, setAskQuery] = useState("");
  const [askLoading, setAskLoading] = useState(false);
  const [askResult, setAskResult] = useState<{
    answer: string;
    citations: Array<{ id: string; title: string; credibilityScore: number }>;
    engine: string;
  } | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{
    type: "alert" | "success" | "info";
    text: string;
  } | null>(null);

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroFrameRef = useRef<HTMLDivElement | null>(null);
  const tickerRow1Ref = useRef<HTMLDivElement | null>(null);
  const tickerRow2Ref = useRef<HTMLDivElement | null>(null);
  const sigPathRef = useRef<SVGPathElement | null>(null);
  const socialsRef = useRef<HTMLElement | null>(null);
  const brushRef = useRef<HTMLDivElement | null>(null);
  const lockerImgRef = useRef<HTMLImageElement | null>(null);

  // Upload form state
  const [title, setTitle] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("Report");
  const [sourceName, setSourceName] = useState("");
  const [content, setContent] = useState("");
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<string | undefined>(undefined);
  const [imageFileName, setImageFileName] = useState<string>("");
  const [uploadMode, setUploadMode] = useState<"single" | "batch">("single");
  const [batchQueue, setBatchQueue] = useState<
    Array<{
      title: string;
      sourceType: SourceType;
      content?: string;
      imageBase64?: string;
      imageMimeType?: string;
      sizeLabel: string;
    }>
  >([]);

  async function fetchCase() {
    setLoading(true);
    try {
      const res = await fetch("/api/case");
      const data = (await res.json()) as CaseState;
      setCaseState(data);
      if (data.evidence.length > 0 && !selectedEvidenceId) {
        setSelectedEvidenceId(data.evidence[0].id);
      }
    } catch {
      setBannerMessage({ type: "alert", text: "Failed to load crisis dossier." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-dismiss toast after 4.5s
  useEffect(() => {
    if (!bannerMessage) return;
    const t = setTimeout(() => setBannerMessage(null), 4500);
    return () => clearTimeout(t);
  }, [bannerMessage]);

  // Preloader 5 starting lights + horizontal blinds exit
  useEffect(() => {
    const t1 = setInterval(() => {
      setActiveLights((n) => (n < 5 ? n + 1 : 5));
    }, 180);
    const t2 = setTimeout(() => setPreloaderDone(true), 1050);
    const t3 = setTimeout(() => setPreloaderHidden(true), 1850);
    return () => {
      clearInterval(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  // Lenis smooth scroll + GSAP ScrollTrigger pinned hero, counter-scrolling tickers, signature draw, fan & dark-chrome flip
  useEffect(() => {
    if (loading) return;

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      autoResize: true,
    });
    lenis.on("scroll", ScrollTrigger.update);

    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    const resizeObs = new ResizeObserver(() => {
      lenis.resize();
      ScrollTrigger.refresh();
    });
    resizeObs.observe(document.body);

    const ctx = gsap.context(() => {
      // Hero Scroll Pin + Frame Shrink + Counter-Scrolling Tickers + Signature Stroke
      if (heroSectionRef.current && heroFrameRef.current) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: heroSectionRef.current,
            start: "top top",
            end: "+=1400",
            scrub: true,
            pin: true,
            onUpdate: (self) => {
              setIsDarkHeader(self.progress > 0.25);
              setHeroMono(self.progress > 0.2);
            },
          },
        });

        tl.to(
          heroFrameRef.current,
          {
            scale: 0.72,
            borderRadius: "24px",
            ease: "none",
          },
          0
        );

        if (tickerRow1Ref.current) {
          tl.to(tickerRow1Ref.current, { x: "-18%", ease: "none" }, 0);
        }
        if (tickerRow2Ref.current) {
          tl.to(tickerRow2Ref.current, { x: "18%", ease: "none" }, 0);
        }
        if (sigPathRef.current) {
          tl.fromTo(
            sigPathRef.current,
            { strokeDashoffset: 1 },
            { strokeDashoffset: 0, ease: "none" },
            0.2
          );
        }
      }

      // Dark header toggle across all dark sections (#statement, #collage, #locker, #hall, #footer)
      ["#statement", "#collage", "#locker", "#hall", "#footer"].forEach((sel) => {
        ScrollTrigger.create({
          trigger: sel,
          start: "top 60px",
          end: "bottom 60px",
          onEnter: () => setIsDarkHeader(true),
          onEnterBack: () => setIsDarkHeader(true),
          onLeave: () => {
            if (sel === "#collage" || sel === "#hall") setIsDarkHeader(false);
          },
          onLeaveBack: () => {
            if (sel === "#locker" || sel === "#footer") setIsDarkHeader(false);
          },
        });
      });

      // Oversized Caveat Brush wipe
      if (brushRef.current) {
        gsap.fromTo(
          brushRef.current,
          { clipPath: "inset(0 100% 0 0)" },
          {
            clipPath: "inset(0 -10% 0 0)",
            duration: 1.1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: brushRef.current,
              start: "top 80%",
              once: true,
            },
          }
        );
      }

      // Staggered parallax on #collage frames
      gsap.utils.toArray<HTMLElement>(".collage-ph").forEach((el, idx) => {
        gsap.to(el, {
          y: idx % 2 === 0 ? -45 : 35,
          ease: "none",
          scrollTrigger: {
            trigger: "#collage",
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        });
      });

      // Full-bleed #locker curtain parallax
      if (lockerImgRef.current) {
        gsap.fromTo(
          lockerImgRef.current,
          { yPercent: -10 },
          {
            yPercent: 10,
            ease: "none",
            scrollTrigger: {
              trigger: "#locker",
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      }

      // Footer cobalt signature stroke draw
      if (footerSigRef.current) {
        gsap.fromTo(
          footerSigRef.current,
          { strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            duration: 1.4,
            ease: "power2.out",
            scrollTrigger: {
              trigger: "#footer",
              start: "top 75%",
              once: true,
            },
          }
        );
      }
    });

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      ctx.revert();
      lenis.destroy();
    };
  }, [loading]);

  // Mac trackpad two-finger horizontal swipe on 3D Crisis Timeline
  useEffect(() => {
    const stage = timelineStageRef.current;
    if (!stage || !caseState) return;
    const len = Math.max(1, caseState.timeline.length);

    function onWheel(e: WheelEvent) {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 16) {
        e.preventDefault();
        const now = Date.now();
        if (now - wheelCooldownRef.current < 320) return;
        wheelCooldownRef.current = now;
        if (e.deltaX > 0) {
          setActiveTimelineIdx((i) => (i + 1) % len);
        } else {
          setActiveTimelineIdx((i) => (i - 1 + len) % len);
        }
      }
    }

    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [caseState]);

  // ⌘K shortcut
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowCmdK((prev) => !prev);
      } else if (e.key === "Escape") {
        setShowCmdK(false);
        setMenuOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleInjectMisleading() {
    setBusyAction("inject");
    setBannerMessage(null);
    try {
      const res = await fetch("/api/inject-misleading", { method: "POST" });
      const data = await res.json();
      if (data.state) {
        setCaseState(data.state);
        setSelectedEvidenceId(data.added?.evidence?.id || null);
        const count = data.added?.contradictionsFound ?? 0;
        setBannerMessage({
          type: count > 0 ? "alert" : "info",
          text:
            count > 0
              ? `CONTRADICTION FLAGGED: "${data.added.evidence.title}" triggered ${count} conflict(s) with exact citations.`
              : `Ingested "${data.added?.evidence?.title}".`,
        });
        document.getElementById("store")?.scrollIntoView({ behavior: "smooth" });
      }
    } catch {
      setBannerMessage({ type: "alert", text: "Failed to inject misleading report." });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleResetDemo() {
    setBusyAction("reset");
    setBannerMessage(null);
    try {
      const res = await fetch("/api/case", { method: "DELETE" });
      const data = (await res.json()) as CaseState;
      setCaseState(data);
      setSelectedEvidenceId(data.evidence[0]?.id || null);
      setBannerMessage({ type: "info", text: "Dossier restored to baseline Monsoon Readiness Drill (India) state." });
    } catch {
      setBannerMessage({ type: "alert", text: "Failed to reset dossier." });
    } finally {
      setBusyAction(null);
    }
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFileName(file.name);
    setImageMimeType(file.type || "image/jpeg");
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);
  }

  function handleDocSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ""));
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      if (text) setContent(text.slice(0, 6000));
    };
    reader.readAsText(file);
  }

  async function handleBatchSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).slice(0, 10);
    if (files.length === 0) return;
    const parsed = await Promise.all(
      files.map(
        (file) =>
          new Promise<{
            title: string;
            sourceType: SourceType;
            content?: string;
            imageBase64?: string;
            imageMimeType?: string;
            sizeLabel: string;
          }>((resolve) => {
            const isImg = file.type.startsWith("image/");
            const cleanTitle = file.name.replace(/\.[^.]+$/, "");
            const sizeLabel = `${Math.max(1, Math.round(file.size / 1024))} KB`;
            const reader = new FileReader();
            reader.onload = () => {
              if (isImg) {
                const res = typeof reader.result === "string" ? reader.result : "";
                resolve({
                  title: cleanTitle,
                  sourceType: "Photo",
                  content: `Uploaded image evidence (${file.name}) for forensic cross-check.`,
                  imageBase64: res.split(",")[1],
                  imageMimeType: file.type || "image/jpeg",
                  sizeLabel,
                });
              } else {
                const txt = typeof reader.result === "string" ? reader.result : "";
                resolve({
                  title: cleanTitle,
                  sourceType: file.name.endsWith(".log") ? "Log" : "Report",
                  content: txt.slice(0, 6000),
                  sizeLabel,
                });
              }
            };
            if (isImg) reader.readAsDataURL(file);
            else reader.readAsText(file);
          })
      )
    );
    setBatchQueue((prev) => [...prev, ...parsed].slice(0, 10));
  }

  async function handleSubmitBatch(e: React.FormEvent) {
    e.preventDefault();
    if (batchQueue.length === 0) return;
    setBusyAction("upload");
    setBannerMessage(null);
    try {
      const res = await fetch("/api/evidence/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: batchQueue.map((b) => ({
            ...b,
            sourceName: sourceName.trim() || "Batch Field Upload",
          })),
        }),
      });
      const data = await res.json();
      if (data.state) {
        setCaseState(data.state);
        if (data.summary?.lastAddedId) {
          setSelectedEvidenceId(data.summary.lastAddedId);
        }
        const added = data.summary?.totalAdded ?? batchQueue.length;
        const conflicts = data.summary?.totalContradictions ?? 0;
        setBannerMessage({
          type: conflicts > 0 ? "alert" : "success",
          text:
            conflicts > 0
              ? `Batch analyzed ${added} file(s) — flagged ${conflicts} contradiction(s)!`
              : `Batch analyzed ${added} file(s) and indexed into timeline.`,
        });
        setShowUploadModal(false);
        setBatchQueue([]);
        setSourceName("");
      }
    } catch {
      setBannerMessage({ type: "alert", text: "Batch analysis failed." });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSubmitEvidence(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || (!content.trim() && !imageBase64)) return;
    setBusyAction("upload");
    setBannerMessage(null);
    try {
      const res = await fetch("/api/evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          sourceType,
          sourceName: sourceName || "Field Submission",
          content,
          imageBase64,
          imageMimeType,
        }),
      });
      const data = await res.json();
      if (data.state) {
        setCaseState(data.state);
        setSelectedEvidenceId(data.added?.evidence?.id || null);
        const count = data.added?.contradictionsFound ?? 0;
        setBannerMessage({
          type: count > 0 ? "alert" : "success",
          text:
            count > 0
              ? `Analyzed "${data.added.evidence.title}" — ${count} contradiction(s) flagged.`
              : `Analyzed "${data.added.evidence.title}" and indexed into timeline.`,
        });
        setShowUploadModal(false);
        setTitle("");
        setSourceName("");
        setContent("");
        setImageBase64(undefined);
        setImageFileName("");
      }
    } catch {
      setBannerMessage({ type: "alert", text: "Evidence ingestion failed." });
    } finally {
      setBusyAction(null);
    }
  }

  const filteredEvidence = useMemo(() => {
    if (!caseState) return [];
    return caseState.evidence.filter((item) => {
      const matchesType = typeFilter === "All" || item.sourceType === typeFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.sourceName.toLowerCase().includes(q) ||
        item.entities.some((ent) => ent.toLowerCase().includes(q)) ||
        item.extractedClaims.some((cl) => cl.toLowerCase().includes(q));
      return matchesType && matchesQuery;
    });
  }, [caseState, searchQuery, typeFilter]);

  const selectedEvidence: EvidenceItem | undefined = useMemo(() => {
    if (!caseState) return undefined;
    return caseState.evidence.find((e) => e.id === selectedEvidenceId) || caseState.evidence[0];
  }, [caseState, selectedEvidenceId]);

  const triageActions = useMemo(() => {
    if (!caseState) return [];
    const actions: Array<{ priority: "CRITICAL" | "HIGH" | "INFO"; text: string }> = [];
    const hasBridgeConflict = caseState.contradictions.some((c) =>
      c.title.toLowerCase().includes("bridge")
    );
    const hasPowerConflict = caseState.contradictions.some(
      (c) => c.title.toLowerCase().includes("power") || c.title.toLowerCase().includes("hospital")
    );
    if (hasBridgeConflict) {
      actions.push({
        priority: "CRITICAL",
        text: "Keep Bridge Span B closed for inspection; route all drill convoys via Bypass Route B.",
      });
    }
    if (hasPowerConflict || caseState.evidence.some((e) => e.content.toLowerCase().includes("generator"))) {
      actions.push({
        priority: "HIGH",
        text: "Schedule backup generator refueling for Relief Camp Alpha (~5h reserve window remaining).",
      });
    }
    if (caseState.contradictions.length > 0) {
      actions.push({
        priority: "HIGH",
        text: `Issue public rebuttal flagging ${caseState.contradictions.length} active contradiction(s) across unverified channels.`,
      });
    }
    return actions;
  }, [caseState]);

  async function handleAskEvidex(questionText?: string) {
    const q = (questionText ?? askQuery).trim();
    if (!q) return;
    if (questionText) setAskQuery(questionText);
    setAskLoading(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      if (data.answer) {
        setAskResult(data);
      }
    } catch {
      setBannerMessage({ type: "alert", text: "AI cross-exam query failed." });
    } finally {
      setAskLoading(false);
    }
  }

  function handleExportDossier() {
    if (!caseState) return;
    const lines = [
      `# EVIDEX FORENSIC DOSSIER — ${caseState.caseName}`,
      `Generated: ${new Date().toISOString()}`,
      `Sources: ${caseState.evidence.length} | Active Contradictions: ${caseState.contradictions.length}`,
      "",
      "## Recommended Triage Actions",
      ...triageActions.map((a, i) => `${i + 1}. [${a.priority}] ${a.text}`),
      "",
      "## Flagged Contradictions",
      ...caseState.contradictions.map(
        (c) =>
          `- **${c.title}** (${c.confidence}% confidence)\n  - Source A (${c.claimA.sourceTitle}): "${c.claimA.quote}"\n  - Source B (${c.claimB.sourceTitle}): "${c.claimB.quote}"\n  - Verdict: ${c.explanation}`
      ),
      "",
      "## Evidence Sources",
      ...caseState.evidence.map(
        (e) => `- **${e.title}** (${e.status}, ${e.credibilityScore}% credibility) — ${e.aiSummary}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `evidex-dossier-${caseState.caseId}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setBannerMessage({ type: "success", text: "Exported Forensic Dossier (.md) report." });
  }

  if (loading || !caseState) {
    return (
      <div className="min-h-screen bg-[#2f4bff] flex items-center justify-center text-[#f6f3ec] font-m text-xs tracking-widest uppercase">
        WARMING THE ENGINE...
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#f6f3ec] text-[#0e0f13] relative">
      {/* 0. ARLO MERREN COBALT HORIZONTAL BLINDS PRELOADER */}
      <div id="preloader-root">
        {!preloaderHidden && (
        <div
          className={`fixed inset-0 z-[100] pointer-events-none flex flex-col ${
            preloaderDone ? "loader-done" : ""
          }`}
        >
          <div className="slats absolute inset-0 flex flex-col">
            {Array.from({ length: 12 }).map((_, i) => (
              <i key={i} />
            ))}
          </div>
          <div
            className={`relative z-10 m-auto flex flex-col items-center gap-5 text-[#f6f3ec] transition-opacity duration-300 ${
              preloaderDone ? "opacity-0" : "opacity-100"
            }`}
          >
            {/* 5 Starting Lights */}
            <div className="flex items-center gap-2.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className={`w-3.5 h-3.5 rounded-full border-[1.5px] border-[#f6f3ec] transition-all duration-150 ${
                    activeLights >= n
                      ? "bg-[#f6f3ec] shadow-[0_0_12px_rgba(246,243,236,0.75)]"
                      : "bg-transparent"
                  }`}
                />
              ))}
            </div>
            {/* Animated SVG Trace */}
            <svg width="110" height="38" viewBox="0 0 110 38" fill="none">
              <path
                d="M6 30 C 26 4, 48 34, 68 12 C 82 -2, 95 26, 104 16"
                stroke="#f6f3ec"
                strokeWidth="2.5"
                strokeLinecap="round"
                pathLength="1"
                className="tracedraw"
              />
            </svg>
            <div className="font-m text-xs font-extrabold tracking-widest">
              CASE 0{activeLights}/05 · VERIFYING SOURCES
            </div>
          </div>
        </div>
        )}
      </div>

      {/* 4-CORNER FIXED CHROME */}
      <header className="fixed top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-[60] flex items-center justify-between pointer-events-none">
        {/* Top-Left Polished Option B Reticle + Pulse Emblem + Wordmark */}
        <a
          href="#"
          className={`pointer-events-auto flex items-center gap-2.5 sm:gap-3.5 px-2.5 py-1.5 rounded-[11px] backdrop-blur-md shadow-sm transition-colors duration-300 ${
            isDarkHeader || menuOpen
              ? "text-[#ecebe6] bg-[#0e0f13]/90"
              : "text-[#0e0f13] bg-[#f6f3ec]/95"
          }`}
        >
          <svg
            width="42"
            height="42"
            viewBox="0 0 44 44"
            fill="none"
            className="w-8 h-8 sm:w-[42px] sm:h-[42px] shrink-0"
            aria-hidden="true"
          >
            {/* Outer targeting ticks */}
            <path
              d="M22 2.5V6.5M22 37.5V41.5M2.5 22H6.5M37.5 22H41.5"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              opacity="0.7"
            />
            {/* Cobalt circular reticle */}
            <circle
              cx="22"
              cy="22"
              r="12.5"
              stroke="#2f4bff"
              strokeWidth="2.4"
            />
            {/* Crisp verification pulse waveform */}
            <path
              d="M14 22.5H17.5L19.8 17.5L22.6 27L25.4 20.5L27 22.5H30"
              stroke="#2f4bff"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-s text-[25px] sm:text-[31px] tracking-[-0.035em] font-normal leading-none">
            evidex
          </span>
        </a>

        {/* Top-Right Action Pill + Asymmetric Hamburger (Exact Arlo Merren 2-button chrome) */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5">
          <button
            onClick={handleInjectMisleading}
            disabled={busyAction !== null}
            className="h-[42px] sm:h-[50px] px-3.5 sm:px-5 rounded-[9px] bg-[#2f4bff] text-[#f6f3ec] font-g text-[14px] sm:text-[18px] font-extrabold tracking-[-0.02em] flex items-center gap-1.5 sm:gap-2 hover:-translate-y-0.5 transition cursor-pointer disabled:opacity-60 shadow-lg shadow-[#2f4bff]/25"
            style={{ fontStretch: "88%" }}
          >
            <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{busyAction === "inject" ? "ANALYZING..." : "INJECT"}</span>
          </button>

          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle Menu"
            className={`w-[42px] h-[42px] sm:w-[50px] sm:h-[50px] rounded-[9px] border-[1.5px] flex flex-col items-center justify-center gap-1.5 transition cursor-pointer ${
              menuOpen
                ? "bg-[#2f4bff] border-[#2f4bff] text-[#f6f3ec]"
                : isDarkHeader
                  ? "bg-[#ecebe6] border-[#ecebe6] text-[#0e0f13]"
                  : "bg-[#f6f3ec]/95 border-[#0e0f13]/85 text-[#0e0f13] backdrop-blur-md shadow-sm"
            }`}
          >
            {menuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <div className="w-5 flex flex-col gap-1.5">
                <span className="h-[2px] w-3 bg-current self-end" />
                <span className="h-[2px] w-4 bg-current self-start" />
              </div>
            )}
          </button>
        </div>
      </header>

      {/* FULLSCREEN WIPE NAVIGATION OVERLAY (#menu) */}
      <div
        className={`fixed inset-0 z-[55] bg-[#0e0f13] text-[#ecebe6] transition-all duration-700 ease-[cubic-bezier(0.7,0,0.2,1)] flex flex-col lg:flex-row ${
          menuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        style={{
          clipPath: menuOpen ? "inset(0 0 0 0)" : "inset(0 0 100% 0)",
        }}
      >
        {/* Left Half: 2x2 Staggered Editorial Photo Tiles */}
        <div className="hidden lg:grid grid-cols-2 gap-4 w-1/2 p-12 pt-28">
          {[
            { label: "FIELD LOG #14", title: "NORTH SPILLWAY", img: "/images/collage-spillway.svg" },
            { label: "TELEMETRY", title: "SUBSTATION B", img: "/images/collage-grid.svg" },
            { label: "INTERCEPT", title: "TELEGRAM ALERT", img: "/images/collage-intercept.svg" },
            { label: "DOSSIER", title: `${caseState.evidence.length} SOURCES`, img: "/images/hero-blueprint.svg" },
          ].map((tile, i) => (
            <div
              key={i}
              style={{
                transitionDelay: `${i * 75}ms`,
                transform: menuOpen ? "scale(1)" : "scale(1.12)",
                opacity: menuOpen ? 1 : 0,
              }}
              className="ph mono relative rounded-xl bg-[#14161c] border border-white/10 overflow-hidden flex flex-col justify-between p-5 transition-all duration-700"
            >
              <img
                src={tile.img}
                alt={tile.title}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
              <span className="relative z-10 cap text-[#6d84ff]">{tile.label}</span>
              <span className="relative z-10 font-g text-xl font-extrabold tracking-tight text-[#ecebe6]">
                {tile.title}
              </span>
            </div>
          ))}
        </div>

        {/* Right Half: Giant Display Links + Animated Cobalt Wavy Strikethrough */}
        <div className="flex-1 flex flex-col justify-center px-8 sm:px-16 pt-24 pb-12 gap-3">
          {[
            { href: "#hero", label: "DOSSIER" },
            { href: "#onoff", label: "SIGNAL" },
            { href: "#hall", label: "ARCHIVE" },
            { href: "#store", label: "CONFLICTS" },
            { href: "#socials", label: "TIMELINE" },
          ].map((link, idx) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className={`mlink relative w-fit font-g font-extrabold uppercase text-[clamp(34px,5vw,70px)] leading-[0.94] tracking-[-0.03em] hover:text-[#6d84ff] transition ${
                idx === 0 ? "active" : ""
              }`}
            >
              {link.label}
              <svg
                viewBox="0 0 200 18"
                preserveAspectRatio="none"
                className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-4 pointer-events-none"
              >
                <path
                  d="M2 10 Q 35 2, 70 10 T 135 10 T 198 8"
                  fill="none"
                  stroke="#2f4bff"
                  strokeWidth="4"
                  pathLength="1"
                  className="sq-path"
                />
              </svg>
            </a>
          ))}

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={() => {
                setMenuOpen(false);
                setShowUploadModal(true);
              }}
              className="px-5 py-3 rounded-full bg-[#2f4bff] text-[#f6f3ec] font-g text-xs font-extrabold uppercase tracking-wider cursor-pointer"
            >
              + ADD EVIDENCE
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                handleResetDemo();
              }}
              className="px-5 py-3 rounded-full border border-white/20 text-[#ecebe6] font-g text-xs font-extrabold uppercase tracking-wider cursor-pointer"
            >
              RESET DOSSIER
            </button>
          </div>
        </div>
      </div>

      {/* Toast & Floating Evidex Reticle Button */}
      <div id="toast-root">
        {bannerMessage && (
          <div className="fixed bottom-4 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-auto z-50 max-w-md rounded-xl bg-[#0e0f13] text-[#ecebe6] border border-[#2f4bff] px-4 py-3 text-xs shadow-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2f4bff] shrink-0 animate-pulse" />
              <span>{bannerMessage.text}</span>
            </div>
            <button onClick={() => setBannerMessage(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Floating Evidex Reticle Button (bottom-left, replaces Next.js dev badge) */}
      <button
        onClick={() => setShowCmdK(true)}
        title="Evidex Command Palette (⌘K)"
        aria-label="Open Evidex Command Palette"
        className="fixed bottom-3 left-3 sm:bottom-5 sm:left-5 z-40 w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#0e0f13]/95 border border-white/15 shadow-xl flex items-center justify-center hover:border-[#2f4bff] hover:scale-105 transition cursor-pointer"
      >
        <svg width="26" height="26" viewBox="0 0 44 44" fill="none" aria-hidden="true">
          <path
            d="M22 2.5V6.5M22 37.5V41.5M2.5 22H6.5M37.5 22H41.5"
            stroke="#f6f3ec"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.75"
          />
          <circle cx="22" cy="22" r="12.5" stroke="#2f4bff" strokeWidth="2.8" />
          <path
            d="M14 22.5H17.5L19.8 17.5L22.6 27L25.4 20.5L27 22.5H30"
            stroke="#2f4bff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* 1. PINNED HERO WITH SCROLL SHRINK + COUNTER-SCROLLING DUAL MARQUEE + SIGNATURE */}
      <div className="hero-pin-wrapper">
        <section
          id="hero"
          ref={heroSectionRef}
          className="relative h-screen w-full overflow-hidden bg-[#0e0f13] flex items-center justify-center"
        >
        {/* Behind-Frame Counter-Scrolling Oversized Ticker Rows */}
        <div className="absolute inset-0 flex flex-col justify-center gap-4 pointer-events-none select-none overflow-hidden">
          <div
            ref={tickerRow1Ref}
            className="whitespace-nowrap font-g font-black uppercase stroke-text text-[clamp(46px,7.2vw,106px)] leading-[0.9] tracking-[-0.02em]"
            style={{ fontStretch: "125%" }}
          >
            EVIDENCE DOES NOT LIE · VERIFY EVERY CLAIM · EVIDENCE DOES NOT LIE · VERIFY EVERY CLAIM ·
          </div>
          <div
            ref={tickerRow2Ref}
            className="whitespace-nowrap font-g font-black italic uppercase text-[#2f4bff] text-[clamp(46px,7.2vw,106px)] leading-[0.9] tracking-[-0.03em] -translate-x-1/4"
            style={{ fontStretch: "75%" }}
          >
            CONTRADICTIONS EXPOSED IN REAL TIME · CONTRADICTIONS EXPOSED IN REAL TIME ·
          </div>
        </div>

        {/* Center Shrinking Editorial Frame */}
        <div
          ref={heroFrameRef}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setHeroCursor({
              x: ((e.clientX - rect.left) / rect.width) * 100,
              y: ((e.clientY - rect.top) / rect.height) * 100,
              active: true,
            });
          }}
          onMouseLeave={() => setHeroCursor((c) => ({ ...c, active: false }))}
          className="relative z-10 w-full h-full bg-[#f6f3ec] topo-bg flex flex-col items-center justify-center px-6 overflow-hidden"
        >
          {/* Cursor-Trail Blueprint Image Reveal Layer */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: heroCursor.active ? 0.92 : 0,
              WebkitMaskImage: `radial-gradient(230px circle at ${heroCursor.x}% ${heroCursor.y}%, black 20%, transparent 75%)`,
              maskImage: `radial-gradient(230px circle at ${heroCursor.x}% ${heroCursor.y}%, black 20%, transparent 75%)`,
            }}
          >
            <img
              src="/images/hero-blueprint.svg"
              alt="Forensic Blueprint"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Top Monogram */}
          <div className="cap text-[#0e0f13]/60 mb-4 tracking-[0.2em]">
            EV · 04 // SIMULATED DRILL SECTOR, INDIA
          </div>

          {/* Mixed-Face Hero Display */}
          <h1 className="text-center max-w-full sm:max-w-5xl leading-[0.92] break-words">
            <span className="block font-s text-[clamp(36px,7.5vw,104px)] font-normal tracking-[-0.035em] text-[#0e0f13]">
              Investigating
            </span>
            <span className="block font-g text-[clamp(38px,8.2vw,116px)] font-extrabold uppercase tracking-[-0.04em] text-[#0e0f13]">
              THE UNKNOWN
            </span>
          </h1>

          <p className="mt-5 max-w-md text-center text-[15px] font-medium leading-[1.35] text-[#0e0f13]/75">
            Drop conflicting crisis logs, alerts, and reports. Evidex extracts a cited timeline and
            flags deception in real time.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setShowUploadModal(true)}
              className="px-6 py-3 rounded-[9px] bg-[#2f4bff] text-[#f6f3ec] font-g text-xs font-extrabold uppercase tracking-wider hover:-translate-y-0.5 transition cursor-pointer"
            >
              + ADD EVIDENCE
            </button>
            <a
              href="#hall"
              className="px-6 py-3 rounded-[9px] border-[1.5px] border-[#0e0f13] text-[#0e0f13] font-g text-xs font-extrabold uppercase tracking-wider hover:bg-[#0e0f13] hover:text-[#f6f3ec] transition"
            >
              VIEW ARCHIVE ↓
            </a>
          </div>

          {/* Animated Cobalt Signature Overlay */}
          <svg
            viewBox="0 0 360 110"
            className="pointer-events-none absolute bottom-10 right-10 w-52 sm:w-64 opacity-85"
            fill="none"
          >
            <path
              ref={sigPathRef}
              d="M14 78 C 42 18, 75 95, 110 42 C 130 12, 145 86, 175 50 C 200 22, 225 82, 260 35 C 285 10, 315 68, 344 45"
              stroke="#2f4bff"
              strokeWidth="4.5"
              strokeLinecap="round"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset="1"
            />
          </svg>

          {/* Bottom-Left Chamfered SVG Badge (.nextcard) */}
          <div className="hidden md:flex absolute bottom-20 left-6 w-[118px] h-[200px] p-3 flex-col justify-between">
            <svg viewBox="0 0 100 180" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
              <path
                d="M1 1 H99 V158 L80 179 H1 Z"
                fill="none"
                stroke="#0e0f13"
                strokeOpacity="0.28"
                strokeWidth="1.2"
              />
            </svg>
            <div className="relative z-10">
              <div className="cap text-[#2f4bff]">TRACK 04</div>
              <div className="font-g font-extrabold text-xs mt-1 leading-tight">THE STARK FILES</div>
            </div>
            <div className="relative z-10">
              <div className="font-m text-xl font-bold text-[#0e0f13]">
                {caseState.evidence.length}
              </div>
              <div className="cap text-[#0e0f13]/60 mt-0.5">ACTIVE SOURCES</div>
            </div>
            <div className="relative z-10 cap text-[#0e0f13]/50">KINETIX · 2026</div>
          </div>
        </div>
      </section>
      </div>

      {/* 2. STATEMENT SECTION (#statement — Dark #0e0f13 + Cobalt Caret Typewriter) */}
      <section id="statement" className="bg-[#0e0f13] text-[#ecebe6] topo-bg-dark py-28 px-6">
        <div className="max-w-5xl mx-auto flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full border border-[#ecebe6]/20 flex items-center justify-center mb-5">
            <span className="font-m text-xs font-bold text-[#6d84ff]">04</span>
          </div>
          <div className="cap text-[#ecebe6]/60 mb-8 tracking-[0.15em]">
            DOOMSDAY 2026 · AI DOCUMENT INTELLIGENCE
          </div>

          <TypewriterHeadline
            className="text-[clamp(30px,5.8vw,86px)] leading-[0.98] tracking-[-0.03em] uppercase"
            segments={[
              { text: "CONFLICTING ", serif: false },
              { text: "reports ", serif: true, accent: true },
              { text: "HIDE THE TRUTH. ", serif: false },
              { text: "EVIDEX ", serif: false },
              { text: "exposes ", serif: true, accent: true },
              { text: "EVERY LIE.", serif: false },
            ]}
          />
        </div>
      </section>

      {/* 2B. EDITORIAL SCRAPBOOK COLLAGE (#collage — Arlo Merren Parallax Photos + Pull Quotes) */}
      <section id="collage" className="bg-[#0e0f13] text-[#ecebe6] py-20 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto space-y-14">
          <div className="flex items-center justify-between">
            <span className="cap text-[#6d84ff] tracking-[0.14em]">
              EVIDENCE SCRAPBOOK // FIELD PLATES
            </span>
            <span className="px-3 py-1 rounded-[6px] border border-white/20 font-m text-[11px]">
              1 / 04
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-4 collage-ph">
              <div className="cap text-[#8b909b] mb-2">DRILL LOG · 13:45 IST</div>
              <div className="ph mono relative aspect-[4/5] border border-white/10">
                <img
                  src="/images/collage-spillway.svg"
                  alt="Field Log #14"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="md:col-span-4 flex flex-col justify-center text-center px-4">
              <p className="font-s italic text-[clamp(20px,2vw,28px)] leading-[1.25] text-[#ecebe6]">
                &ldquo;In a crisis, misinformation travels faster than rescue convoys. Every source
                must answer to the timeline.&rdquo;
              </p>
              <span className="cap text-[#6d84ff] mt-4">TRACK 04 · THE STARK FILES</span>
            </div>

            <div className="md:col-span-4 collage-ph md:mt-16">
              <div className="cap text-[#8b909b] mb-2">GRID TELEMETRY · 14:28 IST</div>
              <div className="ph relative aspect-[4/3] border border-white/10">
                <img
                  src="/images/collage-grid.svg"
                  alt="Substation B Telemetry"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center pt-4">
            <div className="md:col-span-5 md:col-start-2 collage-ph">
              <div className="cap text-[#2f4bff] mb-2">INTERCEPT, 15:05 IST</div>
              <div className="ph relative aspect-square border border-[#2f4bff]/40">
                <img
                  src="/images/collage-intercept.svg"
                  alt="Signal Intercept"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="md:col-span-5 collage-ph">
              <div className="cap text-[#8b909b] mb-2">CROSS-CHECK MATRIX, 2026</div>
              <div className="ph mono relative aspect-[16/10] border border-white/10">
                <img
                  src="/images/hero-blueprint.svg"
                  alt="Blueprint Matrix"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SPLIT PORTAL (#onoff — Warm Paper #f1ede4 with Caveat Brush Hover Scribbles) */}
      <section id="onoff" className="relative bg-[#f1ede4] text-[#0e0f13] topo-bg py-32 px-6 overflow-hidden">
        <div className="relative z-10 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          {/* Left Column: TRUE / SIGNAL */}
          <div
            onClick={() => setShowUploadModal(true)}
            className="oo-col relative md:text-right flex flex-col md:items-end cursor-pointer group"
          >
            <span className="scrib font-b text-[#2f4bff] text-[clamp(64px,8vw,120px)] leading-none -rotate-12 mb-[-18px] select-none">
              verified!
            </span>
            <h2 className="leading-[0.9]">
              <span className="block font-s text-[clamp(44px,6vw,88px)]">TRUE</span>
              <span className="block font-g font-extrabold uppercase text-[clamp(44px,6vw,88px)] tracking-[-0.04em]">
                SIGNAL
              </span>
            </h2>
            <p className="mt-4 max-w-xs text-[15px] font-medium leading-[1.3] text-[#0e0f13]/75">
              Upload field logs, alerts, or disaster photos to index verified claims onto the timeline.
            </p>
            <div className="mt-6">
              <span className="ibtn">
                <Plus className="w-5 h-5" />
              </span>
            </div>
          </div>

          {/* Right Column: FALSE / NOISE */}
          <div
            onClick={handleInjectMisleading}
            className="oo-col relative text-left flex flex-col items-start cursor-pointer group"
          >
            <span className="scrib font-b text-[#2f4bff] text-[clamp(64px,8vw,120px)] leading-none -rotate-12 mb-[-18px] select-none">
              flagged!
            </span>
            <h2 className="leading-[0.9]">
              <span className="block font-s text-[clamp(44px,6vw,88px)]">FALSE</span>
              <span className="block font-g font-extrabold uppercase text-[clamp(44px,6vw,88px)] tracking-[-0.04em]">
                NOISE
              </span>
            </h2>
            <p className="mt-4 max-w-xs text-[15px] font-medium leading-[1.3] text-[#0e0f13]/75">
              Inject a spoofed emergency bulletin and watch Evidex flag contradictions instantly.
            </p>
            <div className="mt-6">
              <span className="ibtn">
                <Flame className="w-5 h-5" />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3B. FULL-BLEED PARALLAX CURTAIN (#locker) */}
      <section id="locker" className="relative h-[62vh] sm:h-[78vh] w-full overflow-hidden bg-[#0b0c10]">
        <img
          ref={lockerImgRef}
          src="/images/locker-curtain.svg"
          alt="Evidex War-Room Archive Curtain"
          className="absolute inset-x-0 -top-[12%] w-full h-[124%] object-cover"
        />
        <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-6">
          <p className="font-s italic text-[clamp(26px,4vw,48px)] text-[#ecebe6] max-w-2xl leading-tight">
            Every contradiction leaves a trace.
          </p>
          <span className="cap text-[#6d84ff] mt-3 tracking-[0.16em]">
            EVIDEX INDIA DRILL ARCHIVE // TRACK 04
          </span>
        </div>
      </section>

      {/* 4. CHAMFERED SVG EVIDENCE ARCHIVE GRID (#hall — Deep Obsidian #0b0c10) */}
      <section id="hall" className="bg-[#0b0c10] text-[#ecebe6] topo-bg-dark py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-14">
            <div className="lg:col-span-7">
              <TypewriterHeadline
                className="text-[clamp(38px,4.5vw,66px)] leading-[0.95] uppercase tracking-[-0.03em]"
                segments={[
                  { text: "EVIDENCE ", serif: false },
                  { text: "THE CASE ARCHIVE", serif: true, accent: true },
                ]}
              />
            </div>
            <div className="lg:col-span-5 flex flex-col gap-3">
              <p className="text-[15px] text-[#c9cbd2] leading-[1.35]">
                Every uploaded source is indexed, scored for credibility, and cross-checked against
                existing records. Click any chamfered card to inspect.
              </p>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8b909b] absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search evidence library, claims, entities..."
                  className="w-full bg-[#14161c] border border-white/15 rounded-full pl-9 pr-4 py-2 text-xs text-[#ecebe6] placeholder-[#8b909b] focus:outline-none focus:border-[#2f4bff]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(["All", "Report", "Log", "Photo", "Alert"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTypeFilter(t)}
                    className={`px-3.5 py-1.5 rounded-full font-m text-[11px] uppercase tracking-wider transition cursor-pointer ${
                      typeFilter === t
                        ? "bg-[#2f4bff] text-[#f6f3ec]"
                        : "border border-white/15 text-[#8b909b] hover:text-white"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Staggered 4-Column Chamfered SVG Cutout Cards (Arlo Merren #hall masonry) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
            {filteredEvidence.map((item, idx) => {
              const isConflict = item.status === "Contradicted";
              const isSelected = selectedEvidence?.id === item.id;
              const plateImg =
                item.sourceType === "Log"
                  ? "/images/collage-spillway.svg"
                  : item.sourceType === "Alert"
                    ? "/images/collage-grid.svg"
                    : "/images/collage-intercept.svg";
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedEvidenceId(item.id);
                    document.getElementById("store")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`group relative aspect-square p-5 flex flex-col justify-between cursor-pointer overflow-hidden ${
                    idx % 2 === 1 ? "lg:mt-24" : ""
                  }`}
                >
                  {/* Background Visual Plate with subtle scrim so SVG text never overlaps card labels */}
                  <img
                    src={plateImg}
                    alt=""
                    className="pointer-events-none absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] object-cover opacity-[0.14] mix-blend-lighten transition-transform duration-700 ease-out group-hover:scale-[1.07] group-hover:-rotate-2"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b0c10]/80 via-[#0b0c10]/35 to-[#0b0c10]/85" />

                  {/* Chamfered SVG Outline Path */}
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <path
                      d="M0.5 0.5 H99.5 V91.5 H62 L56 99.5 H0.5 Z"
                      fill={isSelected ? "rgba(47,75,255,0.08)" : "rgba(255,255,255,0.015)"}
                      stroke={isConflict || isSelected ? "#2f4bff" : "#2a2d35"}
                      strokeWidth="0.8"
                      className="group-hover:stroke-[#2f4bff] transition-colors duration-300"
                    />
                  </svg>

                  <div className="relative z-10 flex items-center justify-between">
                    <span className="cap text-[#8b909b]">{item.sourceType}</span>
                    <span
                      className={`font-m text-[10px] px-2 py-0.5 rounded-full ${
                        isConflict
                          ? "bg-[#2f4bff] text-[#f6f3ec]"
                          : "border border-white/15 text-[#ecebe6]"
                      }`}
                    >
                      {item.status.toUpperCase()} · {item.credibilityScore}%
                    </span>
                  </div>

                  <div className="relative z-10 my-auto py-3">
                    <h3 className="font-g text-base font-extrabold tracking-tight text-[#ecebe6] group-hover:text-[#6d84ff] transition">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[11px] text-[#8b909b] line-clamp-3 leading-relaxed">
                      &ldquo;{item.content}&rdquo;
                    </p>
                  </div>

                  {/* Bottom Metadata Row (positioned cleanly above chamfered notch) */}
                  <div className="relative z-10 flex items-center justify-between gap-2 pb-2.5">
                    <span className="text-[10px] text-[#8b909b] truncate max-w-[56%]">
                      {item.sourceName}
                    </span>
                    <span className="font-s italic text-xs text-[#6d84ff] shrink-0">
                      {item.timestamp.replace("2026-12-18 ", "").replace("2026-12-17 ", "")}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. CURVED ELLIPTICAL ARCH CONTRADICTION & INSPECTOR STAGE (#store — Warm Paper #f1ede4) */}
      <section
        id="store"
        className="relative bg-[#f1ede4] text-[#0e0f13] pt-20 sm:pt-24 pb-20 sm:pb-24 px-4 sm:px-6 overflow-hidden"
        style={{
          borderRadius: "50% 50% 0 0 / 6vh 6vh 0 0",
          marginTop: "-5vh",
        }}
      >
        <div className="max-w-7xl mx-auto space-y-12 sm:space-y-14 min-w-0">
          {/* Contradiction Engine */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div className="min-w-0 max-w-full">
                <div className="cap text-[#2f4bff] mb-2">FORENSIC CROSS-CHECK</div>
                <TypewriterHeadline
                  className="text-[clamp(24px,4.2vw,58px)] leading-[0.98] uppercase tracking-[-0.03em] break-words"
                  segments={[
                    { text: "ACTIVE ", serif: false },
                    { text: "CONTRADICTIONS", serif: true, accent: true },
                  ]}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={handleExportDossier}
                  className="px-4 py-3 rounded-full border border-[#0e0f13]/25 bg-white/60 text-[#0e0f13] font-g text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 hover:bg-[#0e0f13] hover:text-[#f6f3ec] transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>EXPORT DOSSIER (.MD)</span>
                </button>
                <button
                  onClick={handleInjectMisleading}
                  disabled={busyAction !== null}
                  className="px-5 py-3 rounded-full bg-[#2f4bff] text-[#f6f3ec] font-g text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 hover:-translate-y-0.5 transition cursor-pointer"
                >
                  <Flame className="w-4 h-4" />
                  <span>INJECT MISLEADING REPORT ↗</span>
                </button>
              </div>
            </div>

            {/* AI Cross-Exam Interrogator + Recommended Triage Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
              <div className="lg:col-span-7 rounded-2xl bg-[#0e0f13] text-[#ecebe6] p-4 sm:p-6 space-y-4 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#6d84ff]" />
                    <span className="cap text-[#6d84ff]">ASK EVIDEX // AI CROSS-EXAM INTERROGATOR</span>
                  </div>
                  {askResult && (
                    <span className="font-m text-[10px] text-[#8b909b] uppercase">
                      {askResult.engine}
                    </span>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskEvidex();
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={askQuery}
                    onChange={(e) => setAskQuery(e.target.value)}
                    placeholder="Ask Evidex across all drill logs..."
                    className="flex-1 min-w-0 bg-[#14161c] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-[#ecebe6] placeholder-[#8b909b] focus:outline-none focus:border-[#2f4bff]"
                  />
                  <button
                    type="submit"
                    disabled={askLoading}
                    className="px-4 py-2.5 rounded-xl bg-[#2f4bff] text-[#f6f3ec] font-g text-xs font-extrabold uppercase flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{askLoading ? "..." : "ASK"}</span>
                  </button>
                </form>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Is Bridge Span B open?",
                    "How much reserve power is left?",
                    "Which sources are contradicted?",
                  ].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleAskEvidex(q)}
                      className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-[#2f4bff] text-[11px] text-[#ecebe6] border border-white/10 transition cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                {askResult && (
                  <div className="p-4 rounded-xl bg-[#14161c] border border-[#2f4bff]/40 space-y-2.5 text-xs">
                    <p className="text-[#ecebe6] leading-relaxed">{askResult.answer}</p>
                    {askResult.citations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {askResult.citations.map((c) => (
                          <button
                            key={c.id}
                            onClick={() => setSelectedEvidenceId(c.id)}
                            className="px-2 py-0.5 rounded bg-[#2f4bff]/20 text-[#6d84ff] border border-[#2f4bff]/35 font-m text-[10px] hover:bg-[#2f4bff] hover:text-white transition cursor-pointer"
                          >
                            [{c.title}] · {c.credibilityScore}%
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-[#f6f3ec] border border-[#0e0f13]/15 p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#2f4bff]" />
                  <span className="cap text-[#2f4bff]">AI RECOMMENDED TRIAGE ACTIONS</span>
                </div>
                <div className="space-y-2.5">
                  {triageActions.map((act, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-[#f1ede4] border border-[#0e0f13]/10 text-xs flex items-start gap-2.5"
                    >
                      <span
                        className={`font-m text-[9px] font-bold px-2 py-0.5 rounded shrink-0 mt-0.5 ${
                          act.priority === "CRITICAL"
                            ? "bg-[#2f4bff] text-[#f6f3ec]"
                            : "bg-[#0e0f13] text-[#ecebe6]"
                        }`}
                      >
                        {act.priority}
                      </span>
                      <span className="text-[#0e0f13]/85 leading-relaxed">{act.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {caseState.contradictions.map((con: Contradiction) => (
                <div
                  key={con.id}
                  className="rounded-2xl bg-[#f6f3ec] border border-[#0e0f13]/15 p-6 space-y-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-g text-lg font-extrabold tracking-tight">{con.title}</h3>
                    <span className="font-m text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#2f4bff] text-[#f6f3ec] shrink-0">
                      {con.confidence}% CONF
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div
                      onClick={() => setSelectedEvidenceId(con.claimA.sourceId)}
                      className="p-3.5 rounded-xl bg-[#f1ede4] border border-[#0e0f13]/10 cursor-pointer hover:border-[#2f4bff] transition"
                    >
                      <div className="cap text-[#0e0f13]/60 mb-1">SOURCE A · {con.claimA.time}</div>
                      <div className="font-bold mb-1">{con.claimA.sourceTitle}</div>
                      <p className="italic text-[#0e0f13]/80">&ldquo;{con.claimA.quote}&rdquo;</p>
                    </div>

                    <div
                      onClick={() => setSelectedEvidenceId(con.claimB.sourceId)}
                      className="p-3.5 rounded-xl bg-[#2f4bff]/[0.07] border border-[#2f4bff]/35 cursor-pointer hover:border-[#2f4bff] transition"
                    >
                      <div className="cap text-[#2f4bff] mb-1">CONFLICTING · {con.claimB.time}</div>
                      <div className="font-bold mb-1">{con.claimB.sourceTitle}</div>
                      <p className="italic text-[#0e0f13]">&ldquo;{con.claimB.quote}&rdquo;</p>
                    </div>
                  </div>

                  <p className="text-xs text-[#0e0f13]/80 leading-relaxed border-t border-[#0e0f13]/10 pt-3">
                    <strong className="text-[#2f4bff]">AI VERDICT:</strong> {con.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Forensic Source Inspector */}
          {selectedEvidence && (
            <div className="rounded-2xl bg-[#0e0f13] text-[#ecebe6] p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="cap text-[#6d84ff] mb-1">
                    FORENSIC INSPECTOR · {selectedEvidence.id.toUpperCase()}
                  </div>
                  <h3 className="font-g text-2xl font-extrabold tracking-tight">
                    {selectedEvidence.title}
                  </h3>
                  <p className="text-xs text-[#8b909b] mt-1">
                    {selectedEvidence.sourceName} · {selectedEvidence.timestamp}
                  </p>
                </div>
                <div className="text-right">
                  <div className="cap text-[#8b909b]">CREDIBILITY</div>
                  <div className="font-m text-3xl font-bold text-[#6d84ff]">
                    {selectedEvidence.credibilityScore}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#14161c] border border-white/10">
                  <div className="cap text-[#8b909b] mb-2">RAW SOURCE CONTENT</div>
                  <p className="leading-relaxed text-[#ecebe6]/90">{selectedEvidence.content}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#14161c] border border-white/10">
                  <div className="cap text-[#6d84ff] mb-2">AI ASSESSMENT</div>
                  <p className="leading-relaxed text-[#ecebe6]/80">{selectedEvidence.aiSummary}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div>
                  <div className="cap text-[#8b909b] mb-2">EXTRACTED CLAIMS</div>
                  <ul className="space-y-1.5">
                    {selectedEvidence.extractedClaims.map((c, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#6d84ff] shrink-0 mt-0.5" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="cap text-[#8b909b] mb-2">ENTITIES</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedEvidence.entities.map((ent, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px]"
                      >
                        {ent}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 6. STILL INTERACTIVE 3D COVERFLOW TIMELINE SLIDER (#socials — #f1ede4 -> #e4e5f2) */}
      <section
        id="socials"
        ref={socialsRef}
        className="relative py-24 overflow-hidden select-none"
        style={{
          background: "linear-gradient(180deg, #f1ede4 0%, #f1ede4 72%, #e4e5f2 100%)",
        }}
      >
        <div className="max-w-6xl mx-auto px-6 flex flex-col items-center text-center mb-10">
          <div className="cap text-[#2f4bff] mb-2">CHRONOLOGICAL RECONSTRUCTION · DRAG OR CLICK TO SLIDE</div>
          <h2 className="leading-[0.95] mb-6">
            <span className="font-g font-extrabold uppercase text-[clamp(32px,4.5vw,60px)] tracking-[-0.03em]">
              CRISIS{" "}
            </span>
            <span className="font-s text-[clamp(32px,4.5vw,60px)] text-[#2f4bff]">TIMELINE</span>
          </h2>

          {/* Manual Slide Controls */}
          <div className="inline-flex items-center gap-3">
            <button
              onClick={() =>
                setActiveTimelineIdx((i) =>
                  (i - 1 + caseState.timeline.length) % Math.max(1, caseState.timeline.length)
                )
              }
              className="h-10 px-4 rounded-full border border-[#0e0f13]/20 bg-white/60 hover:bg-[#2f4bff] hover:text-[#f6f3ec] hover:border-[#2f4bff] font-m text-xs font-bold uppercase transition cursor-pointer"
            >
              ← Prev
            </button>
            <span className="font-m text-xs font-bold text-[#0e0f13]/70 px-2">
              {String((activeTimelineIdx % Math.max(1, caseState.timeline.length)) + 1).padStart(2, "0")} /{" "}
              {String(caseState.timeline.length).padStart(2, "0")}
            </span>
            <button
              onClick={() =>
                setActiveTimelineIdx((i) => (i + 1) % Math.max(1, caseState.timeline.length))
              }
              className="h-10 px-4 rounded-full border border-[#0e0f13]/20 bg-white/60 hover:bg-[#2f4bff] hover:text-[#f6f3ec] hover:border-[#2f4bff] font-m text-xs font-bold uppercase transition cursor-pointer"
            >
              Next →
            </button>
          </div>
        </div>

        {/* Still 3D Coverflow Stage (Swipe/Drag/Trackpad Left or Right) */}
        <div
          ref={timelineStageRef}
          onPointerDown={(e) => {
            dragStartXRef.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (dragStartXRef.current === null) return;
            const dx = e.clientX - dragStartXRef.current;
            dragStartXRef.current = null;
            const len = Math.max(1, caseState.timeline.length);
            if (dx < -40) {
              setActiveTimelineIdx((i) => (i + 1) % len);
            } else if (dx > 40) {
              setActiveTimelineIdx((i) => (i - 1 + len) % len);
            }
          }}
          className="relative h-[340px] sm:h-[360px] w-full overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing"
          style={{ perspective: "1300px" }}
        >
          {caseState.timeline.map((ev, idx) => {
            const len = caseState.timeline.length;
            const active = activeTimelineIdx % Math.max(1, len);
            let diff = idx - active;
            if (diff > len / 2) diff -= len;
            if (diff < -len / 2) diff += len;

            const absDiff = Math.abs(diff);
            const isCenter = diff === 0;

            return (
              <div
                key={ev.id}
                onClick={() => {
                  if (isCenter) {
                    setSelectedEvidenceId(ev.sourceId);
                    document.getElementById("store")?.scrollIntoView({ behavior: "smooth" });
                  } else {
                    setActiveTimelineIdx(idx);
                  }
                }}
                style={{
                  transform: `translateX(${diff * 235}px) translateZ(${-absDiff * 115}px) rotateY(${
                    diff * -26
                  }deg) scale(${isCenter ? 1.04 : Math.max(0.76, 1 - absDiff * 0.12)})`,
                  zIndex: 30 - absDiff,
                  opacity: absDiff > 2 ? 0 : 1 - absDiff * 0.18,
                  pointerEvents: absDiff > 2 ? "none" : "auto",
                  transition: "transform 0.55s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.45s ease",
                }}
                className={`absolute w-[250px] sm:w-[275px] h-[315px] rounded-[22px] p-5 text-left flex flex-col justify-between border shadow-2xl cursor-pointer ${
                  ev.isContradicted
                    ? "bg-[#2f4bff] text-[#f6f3ec] border-[#2f4bff]"
                    : "bg-[#0e0f13] text-[#ecebe6] border-white/15"
                }`}
              >
                <div className="flex items-center justify-between font-m text-[11px]">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {ev.time}
                  </span>
                  <span className="cap">
                    {ev.isContradicted ? "CONTRADICTED" : ev.severity}
                  </span>
                </div>
                <div>
                  <div className="font-g font-extrabold text-base leading-tight mb-2">
                    {ev.location}
                  </div>
                  <p className="text-xs opacity-85 leading-relaxed line-clamp-4">{ev.summary}</p>
                </div>
                <div className="cap opacity-70 flex items-center justify-between">
                  <span>{isCenter ? "INSPECT SOURCE" : "SLIDE TO CENTER"}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7. PARTNERS & AWS STACK WITH OVERSIZED CAVEAT BRUSH REVEAL (#partners) */}
      <section id="partners" className="bg-[#f1ede4] text-[#0e0f13] py-24 px-6 relative overflow-hidden">
        <div className="max-w-6xl mx-auto relative">
          <div
            ref={brushRef}
            className="pointer-events-none select-none font-b text-[#2f4bff]/20 text-[clamp(110px,16vw,230px)] leading-none -rotate-6 text-center mb-[-50px]"
          >
            Together
          </div>
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 items-end mb-12">
            <div>
              <h2 className="font-g font-extrabold uppercase text-[clamp(30px,4vw,52px)] leading-[0.95] tracking-[-0.03em]">
                ENGINEERED FOR <span className="font-s font-normal text-[#2f4bff]">TRUTH</span>
              </h2>
            </div>
            <p className="text-sm text-[#0e0f13]/75 md:text-right">
              Built for DOOMSDAY 2026 (Track 04 — The Stark Files) by Team Kinetix.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 text-center items-center border-y border-[#0e0f13]/15 py-6">
            <span className="font-g font-black tracking-tight text-lg">BEDROCK</span>
            <span className="font-s italic text-xl">Gemini AI</span>
            <span className="font-m tracking-[0.22em] text-sm font-bold">S3 VAULT</span>
            <span className="font-g font-extrabold italic text-lg">DYNAMODB</span>
            <span className="px-3 py-1 rounded-full border border-[#0e0f13] text-xs font-bold mx-auto">
              next.js
            </span>
            <span className="font-g font-black text-base">KINETIX/04</span>
          </div>
        </div>
      </section>

      {/* 8. NOTCHED DARK FOOTER (#footer) WITH CURVED SVG TAB & MARQUEE */}
      <footer
        id="footer"
        className="pt-20 pb-8 px-4 sm:px-8"
        style={{
          background: "linear-gradient(180deg, #f1ede4 0%, #c9d1fb 22%, #2f4bff 60%)",
        }}
      >
        <div className="max-w-7xl mx-auto relative bg-[#14161c] text-[#ecebe6] rounded-[26px] pt-16 pb-8 px-6 sm:px-12 overflow-hidden topo-bg-dark">
          {/* Top Center Curved SVG Tab */}
          <svg
            viewBox="0 0 420 38"
            className="absolute -top-[36px] left-1/2 -translate-x-1/2 w-[320px] sm:w-[420px] h-[38px]"
            preserveAspectRatio="none"
          >
            <path d="M0 38 C70 38, 95 2, 160 2 H260 C325 2, 350 38, 420 38 Z" fill="#14161c" />
          </svg>

          <div className="relative text-center max-w-2xl mx-auto mb-10">
            <svg
              viewBox="0 0 360 90"
              className="pointer-events-none mx-auto mb-[-18px] w-44 opacity-90"
              fill="none"
            >
              <path
                ref={footerSigRef}
                d="M16 64 C 46 14, 78 78, 114 34 C 138 10, 152 72, 184 40 C 210 18, 236 68, 272 28 C 296 8, 322 56, 346 38"
                stroke="#2f4bff"
                strokeWidth="4"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
              />
            </svg>
            <h2 className="font-g font-extrabold uppercase text-[clamp(32px,4.4vw,64px)] leading-[0.95] tracking-[-0.03em]">
              VERIFY FAST, <span className="font-s font-normal text-[#6d84ff]">EVERY CASE.</span>
            </h2>
            {/* Flanking Footer Nav Columns (Arlo Merren 13% inset style) */}
            <div className="mt-8 grid grid-cols-2 gap-8 text-xs font-m">
              <div className="text-left">
                <div className="cap text-[#6d84ff] mb-2">PAGES</div>
                <div className="flex flex-col gap-1.5 text-[#ecebe6]/80">
                  <a href="#hero" className="hover:text-white">Dossier</a>
                  <a href="#hall" className="hover:text-white">Archive</a>
                  <a href="#store" className="hover:text-white">Contradictions</a>
                </div>
              </div>
              <div className="text-right">
                <div className="cap text-[#6d84ff] mb-2">TEAM KINETIX</div>
                <div className="flex flex-col gap-1.5 text-[#ecebe6]/80">
                  <span>Kumaresh · 2026BCS-052</span>
                  <span>Komal Sharma · 2026BCS-049</span>
                  <span>Track 04 · Doomsday 2026</span>
                </div>
              </div>
            </div>
          </div>

          {/* Horizontal Marquee */}
          <div className="overflow-hidden border-y border-white/10 py-4 my-8">
            <div className="marq-track gap-12 font-m text-xs uppercase tracking-[0.2em] text-[#8b909b]">
              <span>EVIDEX // TRACK 04 THE STARK FILES</span>
              <span className="text-[#6d84ff]">TEAM KINETIX</span>
              <span>KUMARESH (2026BCS-052)</span>
              <span>KOMAL SHARMA (2026BCS-049)</span>
              <span>DOOMSDAY 2026</span>
              <span>EVIDEX // TRACK 04 THE STARK FILES</span>
              <span className="text-[#6d84ff]">TEAM KINETIX</span>
              <span>KUMARESH (2026BCS-052)</span>
              <span>KOMAL SHARMA (2026BCS-049)</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-[11px] font-m text-[#8b909b]">
            <span>© 2026 EVIDEX · TEAM KINETIX</span>
            <div className="flex items-center gap-4">
              <button onClick={() => setShowCmdK(true)} className="hover:text-white cursor-pointer">
                SEARCH ⌘K
              </button>
              <button onClick={handleResetDemo} className="hover:text-white cursor-pointer">
                RESET DOSSIER
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* ⌘K COMMAND PALETTE */}
      {showCmdK && (
        <div
          onClick={() => setShowCmdK(false)}
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-start justify-center pt-24 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] rounded-2xl bg-[#0e0f13] text-[#ecebe6] border border-white/15 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
              <Command className="w-4 h-4 text-[#6d84ff]" />
              <input
                autoFocus
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Search evidence or run action..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                onClick={() => setShowCmdK(false)}
                className="font-m text-[10px] px-2 py-0.5 rounded bg-white/10 cursor-pointer"
              >
                esc
              </button>
            </div>
            <div className="p-2 max-h-72 overflow-y-auto space-y-1 text-xs">
              <button
                onClick={() => {
                  setShowCmdK(false);
                  handleInjectMisleading();
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#2f4bff] text-left cursor-pointer"
              >
                <span>Inject Misleading Report (Demo)</span>
                <span className="font-m text-[10px]">ACTION</span>
              </button>
              <button
                onClick={() => {
                  setShowCmdK(false);
                  setShowUploadModal(true);
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#2f4bff] text-left cursor-pointer"
              >
                <span>Upload New Evidence</span>
                <span className="font-m text-[10px]">ACTION</span>
              </button>
              {caseState.evidence
                .filter((e) => e.title.toLowerCase().includes(cmdQuery.toLowerCase()))
                .map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSelectedEvidenceId(item.id);
                      setShowCmdK(false);
                      document.getElementById("store")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/10 text-left cursor-pointer"
                  >
                    <span className="truncate">{item.title}</span>
                    <span className="font-m text-[10px] text-[#6d84ff]">
                      {item.credibilityScore}%
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ADD EVIDENCE MODAL */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[90] flex items-center justify-center p-4">
          <div className="rounded-2xl bg-[#0e0f13] text-[#ecebe6] border border-white/15 max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-g text-lg font-extrabold uppercase">Ingest Crisis Evidence</h3>
              <button
                onClick={() => setShowUploadModal(false)}
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Single vs Batch Mode Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#14161c] border border-white/10 text-xs font-m">
              <button
                type="button"
                onClick={() => setUploadMode("single")}
                className={`py-2 rounded-lg font-bold uppercase transition cursor-pointer ${
                  uploadMode === "single" ? "bg-[#2f4bff] text-[#f6f3ec]" : "text-[#8b909b] hover:text-white"
                }`}
              >
                Single Source
              </button>
              <button
                type="button"
                onClick={() => setUploadMode("batch")}
                className={`py-2 rounded-lg font-bold uppercase transition cursor-pointer ${
                  uploadMode === "batch" ? "bg-[#2f4bff] text-[#f6f3ec]" : "text-[#8b909b] hover:text-white"
                }`}
              >
                Batch Analyzer
              </button>
            </div>

            {uploadMode === "batch" ? (
              <form onSubmit={handleSubmitBatch} className="space-y-3 text-xs">
                <input
                  type="text"
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder="Shared Source Name (optional, e.g. Field Unit Batch)"
                  className="w-full bg-[#14161c] border border-white/15 rounded-xl px-3.5 py-2.5"
                />
                <label className="flex flex-col items-center justify-center gap-1.5 border border-dashed border-white/25 rounded-xl p-5 cursor-pointer hover:border-[#2f4bff] text-[#8b909b] text-center">
                  <Upload className="w-5 h-5 text-[#6d84ff]" />
                  <span className="text-[#ecebe6] font-semibold">
                    Select multiple logs, docs, or photos (up to 10)
                  </span>
                  <span className="text-[11px]">.txt, .md, .log, .json, .csv, .png, .jpg</span>
                  <input
                    type="file"
                    multiple
                    accept=".txt,.md,.log,.json,.csv,text/plain,image/png,image/jpeg,image/webp"
                    onChange={handleBatchSelect}
                    className="hidden"
                  />
                </label>

                {batchQueue.length > 0 && (
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                    {batchQueue.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#14161c] border border-white/10"
                      >
                        <div className="truncate pr-2">
                          <span className="font-m text-[10px] text-[#6d84ff] mr-2">
                            {item.sourceType.toUpperCase()}
                          </span>
                          <span className="text-[#ecebe6]">{item.title}</span>
                          <span className="text-[#8b909b] ml-2">({item.sizeLabel})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBatchQueue((q) => q.filter((_, i) => i !== idx))}
                          className="text-[#8b909b] hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowUploadModal(false)}
                    className="px-4 py-2 rounded-full border border-white/20 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyAction === "upload" || batchQueue.length === 0}
                    className="px-5 py-2 rounded-full bg-[#2f4bff] text-[#f6f3ec] font-bold cursor-pointer disabled:opacity-50"
                  >
                    {busyAction === "upload"
                      ? "Cross-Checking Batch..."
                      : `Analyze Batch (${batchQueue.length})`}
                  </button>
                </div>
              </form>
            ) : (
            <form onSubmit={handleSubmitEvidence} className="space-y-3 text-xs">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Evidence Title *"
                className="w-full bg-[#14161c] border border-white/15 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#2f4bff]"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value as SourceType)}
                  className="w-full bg-[#14161c] border border-white/15 rounded-xl px-3.5 py-2.5"
                >
                  <option value="Report">Report</option>
                  <option value="Log">Field Log</option>
                  <option value="Photo">Photo</option>
                  <option value="Alert">Alert</option>
                </select>
                <input
                  type="text"
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder="Source Name"
                  className="w-full bg-[#14161c] border border-white/15 rounded-xl px-3.5 py-2.5"
                />
              </div>
              <label className="flex items-center justify-center gap-2 border border-dashed border-white/20 rounded-xl p-2.5 cursor-pointer hover:border-[#2f4bff] text-[#8b909b]">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Document (.txt, .md, .log, .json, .csv)</span>
                <input
                  type="file"
                  accept=".txt,.md,.log,.json,.csv,text/plain"
                  onChange={handleDocSelect}
                  className="hidden"
                />
              </label>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste field log, bulletin, or report content..."
                className="w-full bg-[#14161c] border border-white/15 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#2f4bff]"
              />
              <label className="flex items-center justify-center gap-2 border border-dashed border-white/20 rounded-xl p-3 cursor-pointer hover:border-[#2f4bff]">
                <Upload className="w-4 h-4" />
                <span>{imageFileName || "Optional: Attach PNG/JPG"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-full border border-white/20 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyAction === "upload"}
                  className="px-5 py-2 rounded-full bg-[#2f4bff] text-[#f6f3ec] font-bold cursor-pointer"
                >
                  {busyAction === "upload" ? "Analyzing..." : "Analyze & Cross-Check"}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
