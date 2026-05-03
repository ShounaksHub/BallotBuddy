/**
 * Component tests for ElectionGuideApp.
 *
 * These cover rendering, quiz interaction, and familiarity level switching.
 * The fetch API is mocked so no real network calls are made.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ElectionGuideApp } from "@/components/ElectionGuideApp";

// Mock fetch globally — we test the UI, not the API
const mockFetch = vi.fn();
global.fetch = mockFetch;

beforeEach(() => {
  mockFetch.mockReset();
  mockFetch.mockResolvedValue({
    status: 200,
    json: async () => ({
      answer: "Mocked Gemini answer about elections.",
      recap: "Recap text",
      suggestions: [
        "Walk me through voting day",
        "How are votes counted?",
        "What happens after voting?",
        "Local vs national elections"
      ],
      source: "gemini"
    })
  });
});

describe("ElectionGuideApp", () => {
  it("renders without crashing", () => {
    render(<ElectionGuideApp />);
    expect(screen.getByRole("main")).toBeInTheDocument();
  });

  it("shows the app heading", () => {
    render(<ElectionGuideApp />);
    expect(
      screen.getByRole("heading", { level: 1, name: /BallotBuddy/i })
    ).toBeInTheDocument();
  });

  it("renders a skip navigation link", () => {
    render(<ElectionGuideApp />);
    const skipLink = screen.getByRole("link", { name: /skip to main content/i });
    expect(skipLink).toBeInTheDocument();
    expect(skipLink).toHaveAttribute("href", "#main-content");
  });

  it("renders the election process phases", () => {
    render(<ElectionGuideApp />);
    expect(screen.getByText("Voter registration")).toBeInTheDocument();
    expect(screen.getByText("Voting")).toBeInTheDocument();
  });

  it("renders all country options in the select", () => {
    render(<ElectionGuideApp />);
    const select = screen.getByRole("combobox");
    expect(select).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /india/i })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /united states/i })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /united kingdom/i })).toBeInTheDocument();
  });

  it("familiarity buttons have correct aria-pressed state", () => {
    render(<ElectionGuideApp />);
    const beginnerBtn = screen.getByRole("button", { name: /beginner/i });
    const intermediateBtn = screen.getByRole("button", { name: /intermediate/i });
    expect(beginnerBtn).toHaveAttribute("aria-pressed", "true");
    expect(intermediateBtn).toHaveAttribute("aria-pressed", "false");
  });

  it("updates aria-pressed when a familiarity level is clicked", () => {
    render(<ElectionGuideApp />);
    const advancedBtn = screen.getByRole("button", { name: /^advanced$/i });
    fireEvent.click(advancedBtn);
    expect(advancedBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("renders the quiz question", () => {
    render(<ElectionGuideApp />);
    expect(
      screen.getByRole("heading", { name: /Which stage usually happens before campaigning\?/i })
    ).toBeInTheDocument();
  });

  it("selecting a correct quiz answer shows positive feedback", async () => {
    render(<ElectionGuideApp />);
    const correctOption = screen.getByRole("button", { name: /Candidate nomination/i });
    fireEvent.click(correctOption);
    await waitFor(() => {
      expect(screen.getByText(/Correct/i)).toBeInTheDocument();
    });
  });

  it("selecting a wrong quiz answer shows guidance feedback", async () => {
    render(<ElectionGuideApp />);
    const wrongOption = screen.getByRole("button", { name: /Vote counting/i });
    fireEvent.click(wrongOption);
    await waitFor(() => {
      expect(screen.getByText(/Not quite/i)).toBeInTheDocument();
    });
  });

  it("shows 'Next question' button after answering and advances quiz", async () => {
    render(<ElectionGuideApp />);
    fireEvent.click(screen.getByRole("button", { name: /Candidate nomination/i }));
    const nextBtn = await screen.findByRole("button", { name: /Next question/i });
    expect(nextBtn).toBeInTheDocument();
    fireEvent.click(nextBtn);
    await waitFor(() => {
      expect(screen.getByText(/What is a constituency\?/i)).toBeInTheDocument();
    });
  });

  it("submits a question and shows loading state", async () => {
    // Make fetch hang so we can observe loading
    mockFetch.mockReturnValue(new Promise(() => {}));
    render(<ElectionGuideApp />);
    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, { target: { value: "How do I register?" } });
    const submitBtn = screen.getByRole("button", { name: /Ask BallotBuddy/i });
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByText(/Thinking/i)).toBeInTheDocument();
    });
  });

  it("renders suggested prompt buttons", () => {
    render(<ElectionGuideApp />);
    expect(
      screen.getByRole("button", { name: /Walk me through voting day/i })
    ).toBeInTheDocument();
  });

  it("renders the timeline section with three phases", () => {
    render(<ElectionGuideApp />);
    // Use getAllByText since these words can appear multiple times in the DOM
    expect(screen.getAllByText(/^Before$/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^During$/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^After$/).length).toBeGreaterThan(0);
  });
});
