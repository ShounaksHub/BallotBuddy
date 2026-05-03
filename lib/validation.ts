/**
 * Zod validation schema for the /api/assistant request body.
 *
 * Validates and sanitises all fields before they are used in API calls or
 * embedded into Gemini prompts.
 */

import { z } from "zod";
import type { AssistantRequest, CountryKey, FamiliarityLevel } from "./electionKnowledge";

const VALID_COUNTRIES: [CountryKey, ...CountryKey[]] = [
  "global",
  "india",
  "united-states",
  "united-kingdom"
];

const VALID_LEVELS: [FamiliarityLevel, ...FamiliarityLevel[]] = [
  "beginner",
  "intermediate",
  "advanced"
];

export const AssistantRequestSchema = z.object({
  question: z
    .string()
    .min(1, "Question must not be empty")
    .max(500, "Question must not exceed 500 characters")
    .transform((val) => val.trim()),
  country: z.enum(VALID_COUNTRIES, {
    error: "Invalid country key"
  }),
  level: z.enum(VALID_LEVELS, {
    error: "Invalid familiarity level"
  }),
  detail: z.enum(["quick", "detailed"] as const, {
    error: "Invalid detail preference"
  })
});

export type ValidatedAssistantRequest = z.infer<typeof AssistantRequestSchema>;

/**
 * Safely parse and validate an incoming request body.
 *
 * @returns `{ success: true, data }` when valid,
 *          `{ success: false, errors }` when invalid
 */
export function safeParseRequest(body: unknown):
  | { success: true; data: AssistantRequest }
  | { success: false; errors: string[] } {
  const result = AssistantRequestSchema.safeParse(body);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => issue.message);
    return { success: false, errors };
  }

  return { success: true, data: result.data as AssistantRequest };
}
