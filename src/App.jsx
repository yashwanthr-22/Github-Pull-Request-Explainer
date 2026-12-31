import { useEffect, useState } from "react";

function LoadingSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="flex gap-2">
        <div className="h-8 flex-1 rounded-lg bg-slate-200/80 dark:bg-zinc-800/80" />
        <div className="h-8 flex-1 rounded-lg bg-slate-200/80 dark:bg-zinc-800/80" />
        <div className="h-8 flex-1 rounded-lg bg-slate-200/80 dark:bg-zinc-800/80" />
      </div>
      <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 space-y-2.5">
        <div className="h-3.5 w-20 bg-slate-200 dark:bg-zinc-800 rounded-full" />
        <div className="h-3 w-full bg-slate-200/70 dark:bg-zinc-800/70 rounded-full" />
        <div className="h-3 w-5/6 bg-slate-200/70 dark:bg-zinc-800/70 rounded-full" />
      </div>
      <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 space-y-2.5">
        <div className="h-3.5 w-36 bg-slate-200 dark:bg-zinc-800 rounded-full" />
        <div className="h-3 w-full bg-slate-200/70 dark:bg-zinc-800/70 rounded-full" />
        <div className="h-3 w-4/6 bg-slate-200/70 dark:bg-zinc-800/70 rounded-full" />
      </div>
    </div>
  );
}

function getBasePrUrl(url) {
  if (!url) return null;
  const match = url.match(/https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/\d+/);
  return match ? match[0] : null;
}

export default function App() {
  const [apiKey, setApiKey] = useState("");
  const [savedKey, setSavedKey] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [expandedFile, setExpandedFile] = useState(0);
  const [copiedId, setCopiedId] = useState(null);
  const [activePrUrl, setActivePrUrl] = useState(null);

  useEffect(() => {
    const syncActiveTab = () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const currentUrl = tabs[0]?.url;
        setActivePrUrl(getBasePrUrl(currentUrl));
      });
    };

    syncActiveTab();

    const handleTabUpdated = (tabId, changeInfo, tab) => {
      if (tab.active && changeInfo.url) {
        setActivePrUrl(getBasePrUrl(changeInfo.url));
      }
    };

    chrome.tabs.onActivated.addListener(syncActiveTab);
    chrome.tabs.onUpdated.addListener(handleTabUpdated);

    chrome.storage.local.get(["geminiApiKey", "prAnalysis"], (result) => {
      if (result.geminiApiKey) {
        setApiKey(result.geminiApiKey);
        setSavedKey(result.geminiApiKey);
      } else {
        setShowSettings(true);
      }

      if (result.prAnalysis) {
        setAnalysis(result.prAnalysis);
      }
    });

    const handleStorageChange = (changes, areaName) => {
      if (areaName !== "local") return;

      if (changes.prAnalysis) {
        setAnalysis(changes.prAnalysis.newValue);
        setExpandedFile(0);
        setActiveTab("overview");
        if (changes.prAnalysis.newValue?.status === "loading") {
          setShowSettings(false);
        }
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);

    return () => {
      chrome.tabs.onActivated.removeListener(syncActiveTab);
      chrome.tabs.onUpdated.removeListener(handleTabUpdated);
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  const handleSaveKey = (e) => {
    e.preventDefault();
    const trimmed = apiKey.trim();
    if (!trimmed) return;

    chrome.storage.local.set({ geminiApiKey: trimmed }, () => {
      setSavedKey(trimmed);
      setSaveMessage("Saved");
      setTimeout(() => {
        setSaveMessage("");
        setShowSettings(false);
      }, 900);
    });
  };

  const handleCopy = async (text, id) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const isMatchingPr =
    Boolean(activePrUrl) && getBasePrUrl(analysis?.prUrl) === activePrUrl;

  const visibleAnalysis = isMatchingPr ? analysis : null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-800 dark:text-zinc-100 p-4 font-sans text-sm antialiased transition-colors">
      {/* Header */}
      <header className="flex items-center justify-between pb-3.5 mb-4 border-b border-slate-200/80 dark:border-zinc-800/80">
        <div className="flex items-center gap-2.5">
          
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-zinc-50">
              PR Explainer
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Junior Dev&apos;s Lifeline
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowSettings((prev) => !prev)}
          className={`px-3 py-1.5 text-xs font-medium rounded-xl border cursor-pointer transition-all ${
            showSettings
              ? "bg-slate-900 text-white border-slate-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100"
              : "bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700"
          }`}
        >
          {showSettings ? "Done" : "API Key"}
        </button>
      </header>

      {/* Settings Drawer */}
      {showSettings && (
        <form
          onSubmit={handleSaveKey}
          className="mb-4 p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-3"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
              Gemini API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste your AIza... key"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 text-xs placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1.5">
              Saved locally in Chrome. Never shared with third-party servers.
            </p>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-xs font-medium cursor-pointer transition"
            >
              Save Key
            </button>
            {saveMessage && (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                ✓ {saveMessage}
              </span>
            )}
          </div>
        </form>
      )}

      {/* Idle State */}
      {!visibleAnalysis && !showSettings && (
        <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/80 dark:border-zinc-800 text-center space-y-2 shadow-xs">
          <div className="w-10 h-10 mx-auto rounded-2xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-500 dark:text-zinc-400">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 3v12m0 0a3 3 0 103 3V9a3 3 0 013-3h3m0 0l-3-3m3 3l-3 3" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-zinc-100">
            Ready to explain a PR
          </p>
          <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed max-w-[240px] mx-auto">
            Open any public GitHub Pull Request and click{" "}
            <span className="font-medium text-indigo-600 dark:text-indigo-400">
               Explain PR
            </span>{" "}
            on the tab bar.
          </p>
        </div>
      )}

      {/* Loading State */}
      {visibleAnalysis?.status === "loading" && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-medium px-1">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
            Analyzing diff with Gemini...
          </div>
          <LoadingSkeleton />
        </div>
      )}

      {/* Error State */}
      {visibleAnalysis?.status === "error" && (
        <div className="p-4 rounded-2xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 space-y-2.5">
          <h2 className="text-xs font-semibold text-rose-700 dark:text-rose-300">
            Couldn&apos;t analyze this PR
          </h2>
          <p className="text-xs text-rose-600 dark:text-rose-200/90 leading-relaxed">
            {visibleAnalysis.error === "MISSING_API_KEY"
              ? "Add your Gemini API key in Settings to start analyzing Pull Requests."
              : visibleAnalysis.error}
          </p>
          {(visibleAnalysis.error === "MISSING_API_KEY" ||
            visibleAnalysis.error?.includes("API key")) && (
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer transition"
            >
              Open API Key Settings
            </button>
          )}
        </div>
      )}

      {/* Success State */}
      {visibleAnalysis?.status === "success" && visibleAnalysis.data && (
        <div className="space-y-4 pb-6">
          {/* Metadata Pills */}
          {visibleAnalysis.meta && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 font-medium">
                {visibleAnalysis.meta.keptFiles} / {visibleAnalysis.meta.totalFiles} files
              </span>
              {visibleAnalysis.meta.skippedFiles?.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800/80 text-slate-500 dark:text-zinc-400">
                  {visibleAnalysis.meta.skippedFiles.length} noisy skipped
                </span>
              )}
              {visibleAnalysis.meta.wasTruncated && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/20">
                  Truncated
                </span>
              )}
            </div>
          )}

          {/* Interactive Segmented Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/60 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800">
            {[
              { id: "overview", label: "Overview" },
              {
                id: "files",
                label: `Files (${visibleAnalysis.data.fileBreakdown?.length || 0})`,
              },
              { id: "learn", label: "Learn & Ask" },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${
                    isActive
                      ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-xs"
                      : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* TAB 1: Overview */}
          {activeTab === "overview" && (
            <div className="space-y-3.5">
              {/* Too Long; Didn't Read Card */}
              <section className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/20 space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                    High Level Summary
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleCopy(visibleAnalysis.data.tldr, "tldr")}
                    className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition bg-white dark:bg-zinc-900 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 shadow-xs hover:bg-indigo-100/70 dark:hover:bg-zinc-800"
                  >
                    {copiedId === "tldr" ? "Copied ✓" : "Copy"}
                  </button>
                </div>
                <p className="text-xs text-slate-700 dark:text-zinc-200 leading-relaxed">
                  {visibleAnalysis.data.tldr}
                </p>
              </section>

              {/* Architecture Changes */}
              <section className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-2.5">
                <h2 className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                  Architecture &amp; Design Changes
                </h2>
                <ul className="space-y-2.5">
                  {visibleAnalysis.data.architectureChanges?.map((item, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed flex gap-2.5"
                    >
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}

          {/* TAB 2: Files */}
          {activeTab === "files" && (
            <section className="space-y-2">
              {visibleAnalysis.data.fileBreakdown?.map((file, idx) => {
                const isOpen = expandedFile === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl bg-white dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800 overflow-hidden shadow-xs transition"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedFile(isOpen ? null : idx)}
                      className="w-full px-3.5 py-3 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-zinc-800/50 cursor-pointer transition"
                    >
                      <span className="font-mono text-[11px] font-medium text-slate-800 dark:text-zinc-200 truncate pr-2">
                        {file.filename}
                      </span>
                      <svg
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-2 text-xs text-slate-600 dark:text-zinc-300 leading-relaxed border-t border-slate-100 dark:border-zinc-800/80">
                        {file.summary}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          {/* TAB 3: Learn & Ask */}
          {activeTab === "learn" && (
            <div className="space-y-4">
              {/* Junior Dev Insights */}
              <section className="space-y-2.5">
                <h2 className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider px-1">
                  Junior Dev Insights
                </h2>
                <div className="space-y-2">
                  {visibleAnalysis.data.juniorDevInsights?.map((insight, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 space-y-1"
                    >
                      <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        {insight.concept}
                      </p>
                      <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                        {insight.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Smart Review Questions */}
              <section className="space-y-2.5">
                <h2 className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider px-1">
                  Review Questions
                </h2>
                <div className="space-y-2">
                  {visibleAnalysis.data.reviewQuestions?.map((question, idx) => {
                    const copyKey = `q-${idx}`;
                    return (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl bg-white dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex items-start justify-between gap-3"
                      >
                        <p className="text-xs text-slate-700 dark:text-zinc-200 leading-relaxed">
                          {question}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleCopy(question, copyKey)}
                          className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition ${
                            copiedId === copyKey
                              ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                              : "bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200/80 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300"
                          }`}
                        >
                          {copiedId === copyKey ? "Copied ✓" : "Copy"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}