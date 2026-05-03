import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, HarmBlockThreshold, HarmCategory } from "@google/genai";
import {
  buildAssistantResponse,
  buildGeminiPrompt,
  type AssistantResponse
} from "@/lib/electionKnowledge";
import { safeParseRequest } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limiter";

export async function POST(request: NextRequest) {
  // ── 1. Rate limiting ──────────────────────────────────────────────────────
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  const rateCheck = checkRateLimit(ip, 20, 60_000);
  if (!rateCheck.success) {
    return NextResponse.json(
      { error: "Too many requests. Please wait before asking again." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((rateCheck.retryAfterMs ?? 60_000) / 1000))
        }
      }
    );
  }

  // ── 2. Input validation ───────────────────────────────────────────────────
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = safeParseRequest(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request.", details: parsed.errors },
      { status: 400 }
    );
  }

  const body = parsed.data;
  const fallback = buildAssistantResponse(body);

  // ── 3. Google Gemini (via official @google/genai SDK) ─────────────────────
  const apiKey = process.env.GOOGLE_GEMINI_API_KEY ?? process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(fallback);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const modelName = process.env.GOOGLE_GEMINI_MODEL ?? "gemini-2.0-flash";

    const result = await ai.models.generateContent({
      model: modelName,
      contents: [{ role: "user", parts: [{ text: buildGeminiPrompt(body) }] }],
      config: {
        temperature: 0.35,
        topP: 0.8,
        maxOutputTokens: 700,
        // ── Safety settings ─────────────────────────────────────────────
        safetySettings: [
          {
            category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
            threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE
          },
          {
            category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
            threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE
          },
          {
            category: HarmCategory.HARM_CATEGORY_HARASSMENT,
            threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE
          },
          {
            category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
            threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE
          }
        ]
      }
    });

    const text = result.text ?? fallback.answer;

    const payload: AssistantResponse = {
      answer: text,
      recap: fallback.recap,
      suggestions: fallback.suggestions,
      source: "gemini"
    };

    return NextResponse.json(payload);
  } catch {
    // Graceful fallback — local guide is always available
    return NextResponse.json(fallback);
  }
}
