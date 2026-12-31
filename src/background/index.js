import { cleanDiff } from "../utils/diffParser.js";
import { explainDiffWithGemini } from "../utils/gemini.js";

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error("Failed to set side panel behavior:", error));

async function runPRAnalysis(prUrl) {
  // 1. Set loading state immediately so the Side Panel can show a skeleton loader
  await chrome.storage.local.set({
    prAnalysis: { status: "loading", prUrl, data: null, meta: null, error: null },
  });

  try {
    // 2. Read the user's saved Gemini API key
    const { geminiApiKey } = await chrome.storage.local.get(["geminiApiKey"]);
    if (!geminiApiKey) {
      throw new Error("MISSING_API_KEY");
    }

    // 3. Normalize PR URL and fetch the raw .diff
    const match = prUrl.match(/https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/\d+/);
    if (!match) {
      throw new Error("Could not parse a valid GitHub PR URL.");
    }

    const diffUrl = `${match[0]}.diff`;
    const response = await fetch(diffUrl);
    if (!response.ok) {
      if (response.status === 404) {
        throw new Error("Diff not found (404). Private repos are not supported yet.");
      }
      throw new Error(`GitHub returned status ${response.status}`);
    }

    const rawDiff = await response.text();
    const cleaned = cleanDiff(rawDiff);

    if (!cleaned.cleanedDiff.trim()) {
      throw new Error("This PR only contains ignored files (lockfiles/assets).");
    }

    // 4. Call Gemini 2.5 Flash with the cleaned diff
    const explanation = await explainDiffWithGemini(cleaned.cleanedDiff, geminiApiKey);

    console.log("Gemini explanation ready:", explanation);

    // 5. Persist the structured result for the React Side Panel
    await chrome.storage.local.set({
      prAnalysis: {
        status: "success",
        prUrl: match[0],
        meta: {
          totalFiles: cleaned.totalFiles,
          keptFiles: cleaned.keptFiles,
          skippedFiles: cleaned.skippedFiles,
          wasTruncated: cleaned.wasTruncated,
        },
        data: explanation,
        error: null,
      },
    });
  } catch (error) {
    console.error("PR Analysis failed:", error.message);
    await chrome.storage.local.set({
      prAnalysis: {
        status: "error",
        prUrl,
        data: null,
        meta: null,
        error: error.message,
      },
    });
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "EXPLAIN_PR") {
    if (sender.tab?.id) {
      chrome.sidePanel.open({ tabId: sender.tab.id });
    }
    sendResponse({ status: "opened" });

    runPRAnalysis(message.url);
  }
});