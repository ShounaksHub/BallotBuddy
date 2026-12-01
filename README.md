<div align="center">
  <img src="docs/assets/ballot-banner.svg" alt="BallotBuddy Civic Guide Banner" width="100%" />
  <br /><br />
  <p>
    <img src="https://img.shields.io/badge/Next.js-16.2-black?style=for-the-badge&logo=next.js" alt="Next.js" />
    <img src="https://img.shields.io/badge/@google/genai-Gemini-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Google Gemini" />
    <img src="https://img.shields.io/badge/Firebase-Hosting-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" alt="Firebase" />
    <img src="https://img.shields.io/badge/Vitest-Zod-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
  </p>
  <img src="docs/assets/ballot-demo.gif" alt="BallotBuddy Civic Assistant Demo" width="84%" />
</div>

<br />

# BallotBuddy - Election Guide Assistant

BallotBuddy is a neutral, conversational civic education assistant that helps users understand how elections work without dense legal language.

## Chosen vertical

**Civic education and voter awareness.** The assistant is designed for first-time voters, students, and curious citizens who want a clear walkthrough of the election process.

## What it does

- Explains the election journey step by step: voter registration, candidate nomination, campaigning, voting, counting, and result declaration.
- Adapts explanations for beginner, intermediate, and advanced users.
- Supports country-specific guidance for a general process, India, the United States, and the United Kingdom.
- Answers common goals like "How do I vote?", "How are votes counted?", "What happens after voting?", and "What is the difference between local and national elections?"
- Includes guided prompt chips, a timeline panel, short recaps, and a rotating 3-question quiz.
- Stays neutral and educational. It does not promote parties, candidates, or ideologies.

For registration deadlines, eligibility, polling locations, and other time-sensitive requirements, confirm the information with the relevant official election authority. The assistant is an educational guide, not an official election service.

## Google Services integration

The app uses **two Google services**:

### 1. Google Gemini (`@google/genai` SDK)

Integration in `app/api/assistant/route.ts`:

- Uses the official `@google/genai` unified SDK (not the legacy package).
- If `GOOGLE_GEMINI_API_KEY` is configured, free-form questions are sent to Gemini with a strict neutral civic education system prompt.
- Explicit **safety settings** are applied for hate speech, dangerous content, harassment, and sexually explicit content.
- If no key is configured, the app falls back to the local curated knowledge base in `lib/electionKnowledge.ts`.
- This keeps the demo usable in offline or reviewer environments while still demonstrating meaningful Google Services usage.

### 2. Firebase Hosting

Configured in `firebase.json` for deployment with:
- Long-cache headers for static assets
- Clean URLs and security headers

## Security

- **Input validation**: All API requests are validated with [Zod](https://zod.dev/) before processing (`lib/validation.ts`).
- **Rate limiting**: The `/api/assistant` route is rate-limited to 20 req/min per IP (`lib/rate-limiter.ts`).
- **Security headers**: CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy are applied globally via `next.config.ts`.
- **API key safety**: The Gemini API key is server-side only and never exposed to the browser.

## Accessibility

- Skip-to-content link for keyboard users
- `aria-live="polite"` on the message list and quiz result
- `aria-pressed` on all toggle buttons (familiarity, depth, quiz options)
- `role="status"` on the source badge
- `fieldset` + `legend` for all grouped controls
- `:focus-visible` keyboard focus ring on all interactive elements
- No `maximumScale` restriction (WCAG 1.4.4 compliant)

## Approach and logic

The assistant combines deterministic civic knowledge with optional AI generation:

1. The user selects a country/system, familiarity level, and answer depth.
2. The chat UI sends the question and context to `/api/assistant`.
3. The API route validates the body with Zod, checks rate limits, then calls Gemini when an API key exists.
4. The same route falls back to local structured answers for reliability and safety.
5. The UI presents short answers, suggested next questions, recaps, and quiz feedback.
6. Changing guide settings (country, level, depth) automatically resets the conversation.

## Getting started

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Optional environment variables

Create `.env.local` if you want Gemini-powered answers:

```bash
GOOGLE_GEMINI_API_KEY=your_google_api_key
GOOGLE_GEMINI_MODEL=gemini-2.0-flash
```

## Deploy to Firebase Hosting

```bash
npm run build
npm install -g firebase-tools
firebase login
firebase init hosting   # point to 'out' directory
firebase deploy
```

## Validation

```bash
npm run lint
npm test              # 42 unit + component tests (Vitest)
npm run typecheck     # TypeScript strict check
npm run build         # Production bundle
```

## Project structure

- `components/ElectionGuideApp.tsx` — interactive assistant UI
- `lib/electionKnowledge.ts` — local country guides, response logic, and Gemini prompt builder
- `lib/validation.ts` — Zod schema for API input validation
- `lib/rate-limiter.ts` — in-memory rate limiter for `/api/assistant`
- `app/api/assistant/route.ts` — server route with Google Gemini integration and fallback
- `app/globals.css` — responsive civic-learning interface styles
- `__tests__/` — Vitest unit tests for knowledge logic and component tests
- `firebase.json` — Firebase Hosting configuration
