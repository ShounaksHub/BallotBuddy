export type FamiliarityLevel = "beginner" | "intermediate" | "advanced";

export type CountryKey = "global" | "india" | "united-states" | "united-kingdom";

export type AssistantRequest = {
  question: string;
  country: CountryKey;
  level: FamiliarityLevel;
  detail: "quick" | "detailed";
};

export type AssistantResponse = {
  answer: string;
  recap: string;
  suggestions: string[];
  source: "local" | "gemini";
};

export type ElectionPhase = {
  title: string;
  beginner: string;
  intermediate: string;
  advanced: string;
};

export type CountryGuide = {
  key: CountryKey;
  name: string;
  system: string;
  voterRegistration: string;
  votingMethod: string;
  counting: string;
  resultDeclaration: string;
  phases: ElectionPhase[];
  quickFacts: string[];
};

export const countryGuides: Record<CountryKey, CountryGuide> = {
  global: {
    key: "global",
    name: "General election process",
    system: "Most democracies follow a public process for registering voters, nominating candidates, campaigning, voting, counting ballots, and declaring winners.",
    voterRegistration: "Eligible people are added to a voter list before election day. Some countries register voters automatically, while others ask citizens to apply.",
    votingMethod: "Voters usually mark a ballot in person, by mail, or through approved early-voting options, depending on local law.",
    counting: "Election workers count valid ballots, check records, and report totals through official channels.",
    resultDeclaration: "Results are declared after counting, audits, and legal checks required by the election authority.",
    quickFacts: [
      "Local elections choose nearby officials such as councils, mayors, or school boards.",
      "National elections choose lawmakers or executive leaders for the whole country.",
      "Rules vary by country, so official election authority websites are the final source for deadlines."
    ],
    phases: [
      {
        title: "Voter registration",
        beginner: "First, eligible voters get their names on the voter list so they can vote.",
        intermediate: "First, election authorities prepare or update voter rolls using applications, address changes, age eligibility, and identity checks.",
        advanced: "First, the voter roll is compiled under legal eligibility rules, with correction windows, objections, removals, and appeals handled before polling."
      },
      {
        title: "Candidate nomination",
        beginner: "Next, people who want to contest file their names and documents.",
        intermediate: "Next, parties or independent candidates submit nomination papers, signatures, fees, and eligibility documents.",
        advanced: "Next, returning officers or election bodies scrutinize nominations, handle withdrawals, and publish the final candidate list."
      },
      {
        title: "Campaigning",
        beginner: "Then candidates explain their ideas and ask voters for support.",
        intermediate: "Then campaigns use rallies, ads, debates, manifestos, and voter outreach within spending and conduct rules.",
        advanced: "Then regulated campaign periods control finance disclosure, advertising rules, media access, silence periods, and ethics complaints."
      },
      {
        title: "Voting",
        beginner: "On voting day, voters choose their preferred candidate or option privately.",
        intermediate: "During voting, officials verify voters, issue ballots or activate machines, protect secrecy, and record turnout.",
        advanced: "During voting, polling stations enforce chain of custody, accessibility, observer access, identity rules, and contingency procedures."
      },
      {
        title: "Counting",
        beginner: "After voting, ballots are counted carefully.",
        intermediate: "After polls close, ballots or machine totals are counted, checked, and reported to the election authority.",
        advanced: "After polls close, counting may include reconciliation, postal ballot verification, provisional ballot review, recount triggers, audits, and tabulation."
      },
      {
        title: "Result declaration",
        beginner: "Finally, the official winner is announced after checks are complete.",
        intermediate: "Finally, authorities certify or declare results once counting, objections, and required verification steps are complete.",
        advanced: "Finally, official certification establishes the legal result, followed by transition, oath-taking, or formation of government."
      }
    ]
  },
  india: {
    key: "india",
    name: "India",
    system: "India is a parliamentary democracy. Voters elect representatives to the Lok Sabha, State Legislative Assemblies, and local bodies. The party or coalition with majority support forms the government.",
    voterRegistration: "Eligible citizens register on the electoral roll through the Election Commission system or local election offices. A voter ID helps, but the key requirement is being on the roll.",
    votingMethod: "Most public elections use Electronic Voting Machines with VVPAT paper audit trails at polling stations.",
    counting: "EVM totals and eligible postal ballots are counted under the supervision of returning officers, with party agents observing.",
    resultDeclaration: "The returning officer declares the winner for each constituency after counting and required checks.",
    quickFacts: [
      "India mainly uses first-past-the-post for Lok Sabha and Assembly constituencies.",
      "A constituency is a geographic area that elects one representative.",
      "The Election Commission of India runs national and state elections independently."
    ],
    phases: []
  },
  "united-states": {
    key: "united-states",
    name: "United States",
    system: "The United States is a federal presidential system. Voters choose officials at local, state, and national levels. Presidential elections use the Electoral College, while Congress is elected by state and district contests.",
    voterRegistration: "Registration rules are set mostly by states. Deadlines, ID rules, early voting, and mail voting options vary by state.",
    votingMethod: "Voters may vote in person on election day, vote early, or vote by mail where available under state rules.",
    counting: "Local election offices count ballots, process mail or provisional ballots, and report unofficial results before certification.",
    resultDeclaration: "Results become official after canvassing and certification. In presidential elections, electors later cast Electoral College votes.",
    quickFacts: [
      "Presidential elections are indirect: voters choose electors pledged to candidates.",
      "Congressional elections are direct contests for House districts and Senate seats.",
      "State and local offices can appear on the same ballot as national races."
    ],
    phases: []
  },
  "united-kingdom": {
    key: "united-kingdom",
    name: "United Kingdom",
    system: "The United Kingdom is a parliamentary democracy. Voters elect Members of Parliament. The party able to command confidence in the House of Commons forms the government.",
    voterRegistration: "Eligible voters must be on the electoral register before the deadline. Voter ID is required for some in-person elections.",
    votingMethod: "Most general election voting happens by paper ballot in constituencies, with postal and proxy voting available for eligible voters.",
    counting: "Ballots are counted locally after polls close, usually through the night for a general election.",
    resultDeclaration: "Returning officers declare constituency results. The national government is formed based on Commons majority support.",
    quickFacts: [
      "UK general elections use first-past-the-post in parliamentary constituencies.",
      "The Prime Minister is not directly elected by a national presidential vote.",
      "Local, devolved, mayoral, and parliamentary elections can use different rules."
    ],
    phases: []
  }
};

countryGuides.india.phases = countryGuides.global.phases;
countryGuides["united-states"].phases = countryGuides.global.phases;
countryGuides["united-kingdom"].phases = countryGuides.global.phases;

const topicSuggestions = [
  "Walk me through voting day",
  "How are votes counted?",
  "What happens after voting?",
  "Local vs national elections"
];

export function buildAssistantResponse({
  question,
  country,
  level,
  detail
}: AssistantRequest): AssistantResponse {
  const guide = countryGuides[country] ?? countryGuides.global;
  const normalized = question.toLowerCase();
  const phaseLines = guide.phases.map((phase, index) => {
    const prefix = ["First", "Then", "Next", "After that", "Finally", "To close"][index] ?? "Next";
    return `${prefix}: ${phase[level]}`;
  });

  let answer = `Sure. For ${guide.name}, here is the ${detail === "quick" ? "quick" : "step-by-step"} version.\n\n`;

  if (normalized.includes("count")) {
    answer += [
      "Counting is like checking a classroom vote, but with stricter controls.",
      `First, officials reconcile ballots with voter records. Next, they count valid ballots. Then, totals are checked and reported. For ${guide.name}: ${guide.counting}`,
      "Observers, audit trails, recount rules, and legal challenges help protect accuracy."
    ].join("\n\n");
  } else if (normalized.includes("vote") && normalized.includes("how")) {
    answer += [
      `1. Confirm you are registered: ${guide.voterRegistration}`,
      "2. Check your polling place, voting hours, and accepted ID rules from the official election authority.",
      `3. Cast your ballot: ${guide.votingMethod}`,
      "4. Review your ballot before submitting it, then keep any receipt or confirmation only if your system provides one."
    ].join("\n");
  } else if (normalized.includes("local") || normalized.includes("national")) {
    answer += [
      "Local elections decide nearby services: roads, schools, water, local safety, and municipal budgets.",
      "National elections decide country-level leadership, laws, taxation, defense, and national policy.",
      "Think of it like apartment management versus the whole city: both matter, but they control different responsibilities."
    ].join("\n\n");
  } else if (normalized.includes("after")) {
    answer += [
      `After voting, ballots are secured and counted. ${guide.counting}`,
      `Then results move from unofficial updates to official declaration. ${guide.resultDeclaration}`,
      "If the law allows recounts, audits, or court challenges, those steps happen before the final legal result is settled."
    ].join("\n\n");
  } else {
    answer += detail === "quick" ? phaseLines.slice(0, 6).join("\n") : [
      `System context: ${guide.system}`,
      phaseLines.join("\n"),
      `Voting method: ${guide.votingMethod}`,
      `Result step: ${guide.resultDeclaration}`
    ].join("\n\n");
  }

  if (level === "beginner") {
    answer += "\n\nSimple analogy: an election is like choosing a class representative, but with official rules so every eligible person's choice is private, counted, and checked.";
  }

  return {
    answer,
    recap: `Recap: elections usually move from registration, to nominations, to campaigning, to voting, to counting, and finally to official results.`,
    suggestions: topicSuggestions,
    source: "local"
  };
}

export function buildGeminiPrompt(request: AssistantRequest) {
  const guide = countryGuides[request.country] ?? countryGuides.global;

  return [
    "You are BallotBuddy, a neutral civic education assistant.",
    "Explain election processes clearly without supporting any party, ideology, or candidate.",
    "Use short paragraphs, simple sequencing, and a friendly guide tone.",
    `User familiarity: ${request.level}. Detail preference: ${request.detail}.`,
    `Country context: ${guide.name}. System: ${guide.system}`,
    "Required coverage when relevant: voter registration, candidate nominations, campaigning, voting, counting, result declaration, timelines, local vs national elections, and neutral examples.",
    "End with one gentle follow-up prompt.",
    `User question: ${request.question}`
  ].join("\n");
}
