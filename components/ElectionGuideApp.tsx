"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildAssistantResponse,
  countryGuides,
  type AssistantResponse,
  type CountryKey,
  type FamiliarityLevel
} from "@/lib/electionKnowledge";

type Message = {
  role: "assistant" | "user";
  text: string;
  source?: "local" | "gemini";
};

const starterQuestion = "Explain the full election process step by step.";

const quizQuestions = [
  {
    question: "Which stage usually happens before campaigning?",
    options: ["Vote counting", "Candidate nomination", "Result declaration"],
    answer: "Candidate nomination",
    explanation:
      "Nominations decide who appears on the ballot before campaigns fully begin."
  },
  {
    question: "What is a constituency?",
    options: [
      "A voting area that elects a representative",
      "A campaign speech",
      "A ballot counting machine"
    ],
    answer: "A voting area that elects a representative",
    explanation:
      "A constituency is a defined geographic area whose voters collectively choose one representative."
  },
  {
    question: "Why are official results sometimes slower than news updates?",
    options: [
      "Officials must verify and certify counts",
      "Campaigning continues after polls close",
      "Voters can change ballots later"
    ],
    answer: "Officials must verify and certify counts",
    explanation:
      "Media projections are estimates. Official results require legal verification, audits, and certification."
  }
];

/** Simple debounce hook — delays invoking `fn` until `delay` ms after last call. */
function useDebounce<T extends (...args: Parameters<T>) => void>(
  fn: T,
  delay: number
): T {
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  return useCallback(
    ((...args: Parameters<T>) => {
      if (timeout.current) clearTimeout(timeout.current);
      timeout.current = setTimeout(() => fn(...args), delay);
    }) as T,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fn, delay]
  );
}

/** Build the welcome message for the current settings. */
function buildWelcome(
  country: CountryKey,
  level: FamiliarityLevel,
  detail: "quick" | "detailed"
): Message {
  const response = buildAssistantResponse({
    question: starterQuestion,
    country,
    level,
    detail
  });
  return { role: "assistant", text: response.answer, source: "local" };
}

export function ElectionGuideApp() {
  const [country, setCountry] = useState<CountryKey>("global");
  const [level, setLevel] = useState<FamiliarityLevel>("beginner");
  const [detail, setDetail] = useState<"quick" | "detailed">("quick");
  const [question, setQuestion] = useState(starterQuestion);
  const [loading, setLoading] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState("");
  const guide = countryGuides[country];

  const initialResponse = useMemo(
    () =>
      buildAssistantResponse({ question: starterQuestion, country, level, detail }),
    [country, detail, level]
  );

  const [messages, setMessages] = useState<Message[]>([
    buildWelcome(country, level, detail)
  ]);

  // Reset conversation whenever the user changes a guide setting
  useEffect(() => {
    setMessages([buildWelcome(country, level, detail)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country, level, detail]);

  const sendRequest = useCallback(
    async (prompt: string) => {
      const cleanPrompt = prompt.trim();
      if (!cleanPrompt) return;

      setMessages((current) => [...current, { role: "user", text: cleanPrompt }]);
      setQuestion("");
      setLoading(true);

      try {
        const response = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: cleanPrompt, country, level, detail })
        });

        if (response.status === 429) {
          setMessages((current) => [
            ...current,
            {
              role: "assistant",
              text: "You're asking very quickly! Please wait a moment before the next question.",
              source: "local"
            }
          ]);
          return;
        }

        const data = (await response.json()) as AssistantResponse;
        setMessages((current) => [
          ...current,
          { role: "assistant", text: data.answer, source: data.source }
        ]);
      } catch {
        const fallback = buildAssistantResponse({
          question: cleanPrompt,
          country,
          level,
          detail
        });
        setMessages((current) => [
          ...current,
          { role: "assistant", text: fallback.answer, source: "local" }
        ]);
      } finally {
        setLoading(false);
      }
    },
    [country, level, detail]
  );

  // Debounced version to prevent rapid-fire requests
  const askAssistant = useDebounce(sendRequest, 300);

  const currentQuiz = quizQuestions[quizIndex];
  const quizTotal = quizQuestions.length;

  const quizResult =
    quizAnswer && quizAnswer === currentQuiz.answer
      ? `✓ Correct. ${currentQuiz.explanation}`
      : quizAnswer
        ? `Not quite — the best answer is: "${currentQuiz.answer}". ${currentQuiz.explanation}`
        : "";

  const advanceQuiz = () => {
    setQuizIndex((i) => (i + 1) % quizTotal);
    setQuizAnswer("");
  };

  const lastSource = messages[messages.length - 1]?.source;

  return (
    <>
      {/* Skip-to-content link for keyboard / screen-reader users */}
      <a href="#main-content" className="skipNav">
        Skip to main content
      </a>

      <main className="appShell" id="main-content">
        <section className="heroBand">
          <div className="heroCopy">
            <span className="eyebrow">Civic education assistant</span>
            <h1>BallotBuddy explains elections without the overwhelm.</h1>
            <p>
              A neutral, conversational guide for first-time voters, students, and
              curious citizens. Choose a country, pick your comfort level, and
              explore each stage step by step.
            </p>
            <div className="heroActions" aria-label="Common questions">
              <button type="button" onClick={() => askAssistant("How do I vote?")}>
                How do I vote?
              </button>
              <button
                type="button"
                onClick={() => askAssistant("What happens after voting?")}
              >
                After voting
              </button>
              <button
                type="button"
                onClick={() => askAssistant("How are votes counted?")}
              >
                Counting votes
              </button>
            </div>
          </div>

          <div className="processVisual" aria-label="Election process visual">
            {guide.phases.map((phase, index) => (
              <div className="processNode" key={phase.title}>
                <span aria-hidden="true">{index + 1}</span>
                <strong>{phase.title}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="workspaceGrid">
          <aside className="controlPanel" aria-label="Assistant settings">
            <div>
              <p className="eyebrow">Personalize</p>
              <h2>Guide settings</h2>
            </div>

            <label>
              Country or system
              <select
                value={country}
                onChange={(event) => setCountry(event.target.value as CountryKey)}
              >
                {Object.values(countryGuides).map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <fieldset>
              <legend>Familiarity</legend>
              <div className="segmented" role="group">
                {(["beginner", "intermediate", "advanced"] as FamiliarityLevel[]).map(
                  (item) => (
                    <button
                      aria-pressed={level === item}
                      className={level === item ? "selected" : ""}
                      key={item}
                      type="button"
                      onClick={() => setLevel(item)}
                    >
                      {item}
                    </button>
                  )
                )}
              </div>
            </fieldset>

            <fieldset>
              <legend>Depth</legend>
              <div className="segmented two" role="group">
                {(["quick", "detailed"] as const).map((item) => (
                  <button
                    aria-pressed={detail === item}
                    className={detail === item ? "selected" : ""}
                    key={item}
                    type="button"
                    onClick={() => setDetail(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </fieldset>

            <section className="factPanel" aria-label={`Quick facts: ${guide.name}`}>
              <h3>{guide.name}</h3>
              <p>{guide.system}</p>
              <ul>
                {guide.quickFacts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </section>
          </aside>

          <section className="chatPanel" aria-label="Election assistant chat">
            <div className="chatHeader">
              <div>
                <p className="eyebrow">Conversation</p>
                <h2>Ask about any election stage</h2>
              </div>
              <span
                role="status"
                aria-label={
                  lastSource === "gemini"
                    ? "Answers powered by Google Gemini"
                    : "Answers from local guide"
                }
              >
                {lastSource === "gemini" ? "Google Gemini" : "Local guide"}
              </span>
            </div>

            <div className="messageList" aria-live="polite" aria-atomic="false">
              {messages.map((message, index) => (
                <article
                  className={`message ${message.role}`}
                  key={`${message.role}-${index}`}
                >
                  <span>{message.role === "assistant" ? "Guide" : "You"}</span>
                  {message.text.split("\n").map((line, lineIndex) => (
                    <p key={`${index}-${lineIndex}`}>{line}</p>
                  ))}
                </article>
              ))}
              {loading && (
                <article className="message assistant" aria-busy="true">
                  <span>Guide</span>
                  <p>Thinking through the clearest neutral explanation...</p>
                </article>
              )}
            </div>

            <form
              className="askBox"
              onSubmit={(event) => {
                event.preventDefault();
                askAssistant(question);
              }}
            >
              <label htmlFor="question">Your question</label>
              <textarea
                id="question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Try: Are you asking about a specific country's election process?"
                maxLength={500}
              />
              <button type="submit" disabled={loading}>
                Ask BallotBuddy
              </button>
            </form>

            <nav className="promptRail" aria-label="Suggested prompts">
              {initialResponse.suggestions.map((prompt) => (
                <button key={prompt} type="button" onClick={() => askAssistant(prompt)}>
                  {prompt}
                </button>
              ))}
            </nav>
          </section>

          <aside className="learningPanel" aria-label="Interactive learning">
            <section aria-labelledby="timeline-heading">
              <p className="eyebrow">Timeline</p>
              <h2 id="timeline-heading">Before, during, after</h2>
              <div className="timeline">
                <div>
                  <span>Before</span>
                  <p>Register, nominate candidates, campaign, prepare polling places.</p>
                </div>
                <div>
                  <span>During</span>
                  <p>Verify voters, cast ballots privately, protect accessibility.</p>
                </div>
                <div>
                  <span>After</span>
                  <p>Count, audit where required, certify, declare results.</p>
                </div>
              </div>
            </section>

            <section className="quizCard" aria-labelledby="quiz-heading">
              <p className="eyebrow">
                Test your understanding ({quizIndex + 1}/{quizTotal})
              </p>
              <h2 id="quiz-heading">{currentQuiz.question}</h2>
              <div className="quizOptions" role="group" aria-label="Quiz answer options">
                {currentQuiz.options.map((option) => (
                  <button
                    aria-pressed={quizAnswer === option}
                    className={quizAnswer === option ? "selected" : ""}
                    key={option}
                    type="button"
                    onClick={() => setQuizAnswer(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {/* aria-live so screen readers announce the feedback */}
              <div aria-live="polite" aria-atomic="true">
                {quizResult && <p className="quizResult">{quizResult}</p>}
              </div>
              {quizAnswer && (
                <button
                  className="secondaryButton"
                  type="button"
                  onClick={advanceQuiz}
                  style={{ marginTop: "10px" }}
                >
                  Next question →
                </button>
              )}
            </section>

            <section className="recapPanel" aria-label="Short recap">
              <p className="eyebrow">Short recap</p>
              <p>{initialResponse.recap}</p>
              <strong>Want me to walk you through how voting day works?</strong>
            </section>
          </aside>
        </section>
      </main>
    </>
  );
}
