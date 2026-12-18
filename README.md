# Evidex — AI Forensic Evidence & Contradiction Board

> **DOOMSDAY 2026 (AWS-SBG IIITM)** · **Track 04 — The Stark Files** · **Team Kinetix** (`Kumaresh` · `2026BCS-052`, `Komal Sharma` · `2026BCS-049`)

## Problem Statement
During large-scale crises, conflicting field reports, social media forwards, sensor alerts, and photographs flood responders, making incident investigation and truth discovery difficult.

## Solution Overview
**Evidex** is an AI-powered forensic investigation and document intelligence platform built on AWS. Responders can upload crisis documents, logs, reports, and disaster photos to automatically extract claims and summaries, browse a searchable evidence library with an interactive 3D timeline, and detect factual contradictions with exact source citations.

## Track 04 Features Implemented
- **AI Document & Image Analysis, Extraction & Summaries:** Ingests text reports, uploaded documents (`.txt`, `.md`, `.log`, `.json`, `.csv`), and images (`PNG`/`JPG`/`WEBP`) via **Amazon Bedrock** (`ConverseCommand`) or **Google Gemini AI**, extracting structured claims, entities, credibility scores, and concise summaries.
- **Searchable Evidence Library & Interactive 3D Timeline:** Filter by source type (`All`, `Report`, `Log`, `Photo`, `Alert`), search across titles, content, entities, and claims (plus `⌘K` Command Palette), and slide through the **3D Coverflow Crisis Timeline** using drag/swipe, Mac trackpad two-finger scroll, or buttons.
- **Contradiction Detection with Source Citations:** Automatically cross-checks incoming evidence against existing records and highlights conflicts with side-by-side quoted citations (`SOURCE A` vs `CONFLICTING`) and AI reasoning.
- **Innovation Edge — Inject Misleading Report:** 1-click **`INJECT`** button injects a spoofed emergency bulletin (`Forged Press Bulletin #99 — All-Clear Notice`) so judges can watch Evidex immediately flag inconsistencies.

## Tech Stack & AWS Architecture
- **Frontend & API:** Next.js (App Router), TypeScript, Tailwind CSS, GSAP, ScrollTrigger, Lenis
- **AI Engine:** Amazon Bedrock (`ConverseCommand` multimodal text + vision) + Google Gemini API support
- **Storage & Database:** Amazon S3 (raw evidence artifacts & images) + Amazon DynamoDB (case state, timeline, contradictions)
- **Hosting:** AWS Amplify / AWS App Runner / Vercel

## Local Development
```bash
npm install
npm run dev
```

## Environment Variables (AWS Live Mode)
```env
AWS_REGION=us-east-1
BEDROCK_MODEL_ID=us.amazon.nova-lite-v1:0
EVIDEX_S3_BUCKET=your-evidex-bucket
EVIDEX_DDB_TABLE=evidex-cases
GEMINI_API_KEY=optional-google-ai-studio-key
```
