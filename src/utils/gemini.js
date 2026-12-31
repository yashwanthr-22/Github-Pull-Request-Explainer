const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  /*tldr (Too Long; Didn't Read) which is changed as High Level Summary in the UI */
  properties: {
    tldr: {
      type: "STRING",
      description:
        "A detailed 3 to 4 sentence plain-English summary explaining the exact problem being solved, what the code did before, and how this PR fixes or improves it.",
    },
    architectureChanges: {
      type: "ARRAY",
      items: { type: "STRING" },
      description:
        "3 to 5 detailed points explaining key architectural, control-flow, or design changes. Each point should be 2-3 sentences and name the specific functions, classes, or data structures involved.",
    },
    fileBreakdown: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          filename: { type: "STRING" },
          summary: {
            type: "STRING",
            description:
              "A thorough 3 to 4 sentence breakdown of what changed in this file, explicitly naming modified functions, variables, conditions, or test cases and why they were changed.",
          },
        },
        required: ["filename", "summary"],
      },
      description: "Detailed explanation of changes for each important file.",
    },
    juniorDevInsights: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          concept: { type: "STRING" },
          explanation: {
            type: "STRING",
            description:
              "A clear 3 to 4 sentence mentor-style explanation of the underlying programming concept, bug pattern, or edge case shown in this diff, tied directly to the actual code.",
          },
        },
        required: ["concept", "explanation"],
      },
      description:
        "2 to 4 edge cases, design patterns, or language quirks a junior developer can learn from this PR.",
    },
    reviewQuestions: {
      type: "ARRAY",
      items: { type: "STRING" },
      description:
        "2 to 3 thoughtful questions a junior dev could ask in the PR review.",
    },
  },
  required: [
    "tldr",
    "architectureChanges",
    "fileBreakdown",
    "juniorDevInsights",
    "reviewQuestions",
  ],
};

async function fetchWithRetry(url, options, maxRetries = 2) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(url, options);

    // Retry only on temporary server overload (503) or rate limit (429)
    if ((response.status === 503 || response.status === 429) && attempt < maxRetries) {
      const delayMs = 1500 * Math.pow(2, attempt); // 1.5s, then 3s
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      continue;
    }

    return response;
  }
}

export async function explainDiffWithGemini(cleanedDiff, apiKey) {
  const prompt = `You are a senior software engineer mentoring a junior developer who is reviewing a real Pull Request.
Analyze the following GitHub Pull Request diff and produce a thorough, accurate technical breakdown.

Rules:
- Be specific and concrete: cite exact function names, variable names, error types, and conditions from the diff.
- Explain the "before vs. after" behavior and the "why" behind each change, not vague high-level summaries.
- Do not invent code or behavior that is not present in the diff.

Git Diff:
${cleanedDiff}`;

  const response = await fetchWithRetry(GEMINI_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
        temperature: 0.2,
      },
    }),
  });

  if (!response.ok) {
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error("Invalid Gemini API key. Please check your key in Settings.");
    }
    if (response.status === 429) {
      throw new Error("Gemini API rate limit reached. Wait a moment and try again.");
    }
    if (response.status === 503) {
      throw new Error("Gemini is temporarily busy. Please try again in a few seconds.");
    }
    throw new Error(`Gemini API error (${response.status}).`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  return JSON.parse(rawText);
}