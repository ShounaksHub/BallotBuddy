import { describe, it, expect } from "vitest";
import {
  buildAssistantResponse,
  buildGeminiPrompt,
  countryGuides
} from "@/lib/electionKnowledge";
import { safeParseRequest } from "@/lib/validation";

// ── buildAssistantResponse ────────────────────────────────────────────────────

describe("buildAssistantResponse", () => {
  const base = { question: "", country: "global" as const, level: "beginner" as const, detail: "quick" as const };

  it("returns an answer, recap, suggestions, and source=local", () => {
    const result = buildAssistantResponse({ ...base, question: "How do I vote?" });
    expect(result.answer).toBeTruthy();
    expect(result.recap).toMatch(/election/i);
    expect(result.suggestions).toHaveLength(4);
    expect(result.source).toBe("local");
  });

  it("covers the 'count' question path", () => {
    const result = buildAssistantResponse({ ...base, question: "How are votes counted?" });
    expect(result.answer).toMatch(/count/i);
  });

  it("covers the 'how do I vote' path", () => {
    const result = buildAssistantResponse({ ...base, question: "How do I vote?" });
    expect(result.answer).toMatch(/register/i);
  });

  it("covers the 'local vs national' path", () => {
    const result = buildAssistantResponse({ ...base, question: "Local vs national elections" });
    expect(result.answer).toMatch(/local/i);
    expect(result.answer).toMatch(/national/i);
  });

  it("covers the 'after voting' path", () => {
    const result = buildAssistantResponse({ ...base, question: "What happens after voting?" });
    expect(result.answer).toMatch(/after/i);
  });

  it("uses detailed mode when requested", () => {
    const quick = buildAssistantResponse({ ...base, question: "overview", detail: "quick" });
    const detailed = buildAssistantResponse({ ...base, question: "overview", detail: "detailed" });
    expect(detailed.answer.length).toBeGreaterThan(quick.answer.length);
  });

  it("adapts phrasing for beginner level", () => {
    const result = buildAssistantResponse({ ...base, level: "beginner", question: "overview" });
    expect(result.answer).toMatch(/analogy/i);
  });

  it("falls back to global guide for unknown country key", () => {
    // @ts-expect-error intentional invalid key
    const result = buildAssistantResponse({ ...base, country: "mars" });
    expect(result.answer).toBeTruthy();
  });

  it("adapts country-specific context for India", () => {
    const result = buildAssistantResponse({ ...base, country: "india", question: "How are votes counted?" });
    expect(result.answer).toMatch(/EVM|India/);
  });

  it("adapts country-specific context for United States", () => {
    const result = buildAssistantResponse({ ...base, country: "united-states", question: "How do I vote?" });
    expect(result.answer).toMatch(/state/i);
  });
});

// ── buildGeminiPrompt ─────────────────────────────────────────────────────────

describe("buildGeminiPrompt", () => {
  const base = { question: "How do I vote?", country: "global" as const, level: "beginner" as const, detail: "quick" as const };

  it("includes the user question", () => {
    const prompt = buildGeminiPrompt(base);
    expect(prompt).toContain("How do I vote?");
  });

  it("includes neutrality instruction", () => {
    const prompt = buildGeminiPrompt(base);
    expect(prompt).toMatch(/neutral/i);
  });

  it("includes country context", () => {
    const prompt = buildGeminiPrompt({ ...base, country: "india" });
    expect(prompt).toMatch(/India/);
  });

  it("includes familiarity level", () => {
    const prompt = buildGeminiPrompt({ ...base, level: "advanced" });
    expect(prompt).toContain("advanced");
  });

  it("ends with a follow-up prompt instruction", () => {
    const prompt = buildGeminiPrompt(base);
    expect(prompt).toMatch(/follow-up/i);
  });
});

// ── countryGuides ─────────────────────────────────────────────────────────────

describe("countryGuides", () => {
  it("has entries for all expected country keys", () => {
    expect(countryGuides).toHaveProperty("global");
    expect(countryGuides).toHaveProperty("india");
    expect(countryGuides).toHaveProperty("united-states");
    expect(countryGuides).toHaveProperty("united-kingdom");
  });

  it("each guide has at least one phase", () => {
    for (const guide of Object.values(countryGuides)) {
      expect(guide.phases.length).toBeGreaterThan(0);
    }
  });

  it("each phase has beginner, intermediate, and advanced text", () => {
    for (const phase of countryGuides.global.phases) {
      expect(phase.beginner).toBeTruthy();
      expect(phase.intermediate).toBeTruthy();
      expect(phase.advanced).toBeTruthy();
    }
  });
});

// ── safeParseRequest (validation) ─────────────────────────────────────────────

describe("safeParseRequest", () => {
  it("accepts a valid request", () => {
    const result = safeParseRequest({
      question: "How do I vote?",
      country: "india",
      level: "beginner",
      detail: "quick"
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.question).toBe("How do I vote?");
    }
  });

  it("trims whitespace from the question", () => {
    const result = safeParseRequest({
      question: "  What is a constituency?  ",
      country: "global",
      level: "intermediate",
      detail: "detailed"
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.question).toBe("What is a constituency?");
    }
  });

  it("rejects an empty question", () => {
    const result = safeParseRequest({
      question: "",
      country: "global",
      level: "beginner",
      detail: "quick"
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });

  it("rejects a question over 500 characters", () => {
    const result = safeParseRequest({
      question: "a".repeat(501),
      country: "global",
      level: "beginner",
      detail: "quick"
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid country key", () => {
    const result = safeParseRequest({
      question: "How do I vote?",
      country: "mars",
      level: "beginner",
      detail: "quick"
    });
    expect(result.success).toBe(false);
    // Error message format may vary across Zod versions — just check it fails
    if (!result.success) {
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });

  it("rejects an invalid familiarity level", () => {
    const result = safeParseRequest({
      question: "How do I vote?",
      country: "global",
      level: "expert",
      detail: "quick"
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid detail value", () => {
    const result = safeParseRequest({
      question: "How do I vote?",
      country: "global",
      level: "beginner",
      detail: "verbose"
    });
    expect(result.success).toBe(false);
  });

  it("rejects a missing field", () => {
    const result = safeParseRequest({
      question: "How do I vote?",
      country: "global"
      // missing level + detail
    });
    expect(result.success).toBe(false);
  });

  it("rejects null input", () => {
    const result = safeParseRequest(null);
    expect(result.success).toBe(false);
  });

  it("accepts all four valid country keys", () => {
    for (const country of ["global", "india", "united-states", "united-kingdom"]) {
      const result = safeParseRequest({
        question: "test",
        country,
        level: "beginner",
        detail: "quick"
      });
      expect(result.success).toBe(true);
    }
  });
});
