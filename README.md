# PR Explainer — Junior Dev's Lifeline

A Chrome Manifest V3 extension that explains complex GitHub Pull Requests in plain English inside the Chrome Side Panel using Google's Gemini API.

Built for junior developers and engineers onboarding onto unfamiliar codebases—get an instant high-level summary, architectural breakdown, file-by-file walkthrough, and thoughtful review questions without leaving GitHub.

---

## Features

- **One-Click GitHub Integration:** Injects an **✨ Explain PR** button directly into GitHub Pull Request navigation bars across all PR tabs (*Conversation*, *Commits*, *Checks*, *Files changed*).
- **Structured AI Breakdown:** Uses Gemini's structured JSON schema to deliver consistent, scannable sections:
  - **Overview:** High-level summary and key architectural/control-flow changes.
  - **Files:** Collapsible, file-by-file breakdown citing exact modified functions, variables, and conditions.
  - **Learn & Ask:** Mentor-style explanations of underlying concepts/edge cases plus suggested PR review questions.
- **Noise-Filtered Diff Pipeline:** Fetches native GitHub `.diff` payloads and automatically strips out lockfiles, binary assets, and generated noise to maximize signal and stay within token limits.
- **Tab-Aware Side Panel:** Automatically syncs with your active browser tab and resets to a clean idle state when you switch away from GitHub.
- **Bring Your Own Key (BYOK):** Stores your Gemini API key locally via `chrome.storage.local`—no external backend server or telemetry.
- **Adaptive Light & Dark Mode:** Automatically matches your system theme with a clean, distraction-free UI and one-click copy buttons.

---

## Engineering Highlights

- **Resilient SPA Injection:** Handles GitHub's Turbo SPA navigation and DOM swaps using `document.documentElement` `MutationObserver`, `turbo:load`/`turbo:render`, and `popstate` listeners, plus extension-context invalidation guards.
- **CORS & Redirect Handling:** Explicitly whitelists `github.com` and `patch-diff.githubusercontent.com` in `manifest.json` host permissions to cleanly follow GitHub's `.diff` redirects from the service worker.
- **Transient Error Resilience:** Implements automatic exponential backoff retries for transient `429` (rate limit) and `503` (service unavailable) responses from the Gemini API.
- **Zero-Backend Privacy:** All diff parsing and API requests happen directly between the user's browser, GitHub, and Google's Gemini API.

---

## Tech Stack

- **Frontend:** React, Tailwind CSS, Vite
- **Extension Platform:** Chrome Manifest V3, `@crxjs/vite-plugin`, Chrome Side Panel API, Chrome Storage API
- **AI Integration:** Google Gemini API (`gemini-3.5-flash-lite`) with strict JSON Schema output

---

## Project Structure

```text
pr-explainer/
├── public/
│   └── icons/              # 16x16, 48x48, and 128x128 PNG extension icons
├── src/
│   ├── background/
│   │   └── index.js        # Service worker (diff fetching, Gemini calls, tab syncing)
│   ├── content/
│   │   └── index.js        # GitHub SPA button injection & message passing
│   ├── utils/
│   │   ├── diffParser.js   # Raw .diff fetcher & lockfile/asset noise filter
│   │   └── gemini.js       # Gemini API client, JSON schema & exponential backoff
│   └── App.jsx             # Side Panel React UI (Overview, Files, Learn & Ask)
├── manifest.json           # Manifest V3 configuration & permissions
└── vite.config.js          # Vite + CRXJS build config
```

---

## Local Setup & Installation

### 1. Clone and Build
```bash
git clone [https://github.com/](https://github.com/)yashwanthr-22/Github-Pull-Request-Explainer.git
cd Github-Pull-Request-Explainer
npm install
npm run build
```

### 2. Load into Chrome
1. Open Chrome and navigate to `chrome://extensions`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the generated **`dist/`** folder.

### 3. Configure Your API Key
1. Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/).
2. Click the **PR Explainer** icon in your Chrome toolbar to open the Side Panel.
3. Open **Settings**, paste your Gemini API key, and save.

---

## Usage

1. Open any public GitHub Pull Request (e.g., `https://github.com/owner/repo/pull/123`).
2. Click the **✨ Explain PR** button in the PR tab bar.
3. Explore the **Overview**, **Files**, and **Learn & Ask** tabs in the Chrome Side Panel.

---

## Privacy & Security

- Your Gemini API key is stored **exclusively on your local machine** using `chrome.storage.local`.
- Pull Request diffs are sent directly from your browser to Google's Gemini API.
- No analytics, tracking, or third-party backend servers are used.

## Screenshots
| Build Your Own API Key | Overview |
| :---: | :---: |
| <img src="Screenshot 1-1.png" alt="Build Your Own API Key" width="400" /> | <img src="Screenshot 2.png" alt="Overview" width="400" /> |

| Files Breakdown |Learn & Ask |
| :---: | :---: |
| <img src="Screenshot 3.png" alt="Files Breakdown" width="400" /> | <img src="Screenshot 4.png" alt="Learn & Ask " width="400" /> |