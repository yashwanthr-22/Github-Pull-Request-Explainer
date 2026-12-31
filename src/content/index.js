const BUTTON_ID = "pr-explainer-lifeline-btn";

function isPRPage() {
  return /^\/[^/]+\/[^/]+\/pull\/\d+/.test(window.location.pathname);
}

function isVisible(el) {
  return Boolean(el && el.offsetParent !== null);
}

function getVisibleTabBar() {
  const commitsLinks = document.querySelectorAll('a[href*="/pull/"][href$="/commits"]');
  for (const link of commitsLinks) {
    const nav = link.closest("nav") || link.parentElement;
    if (isVisible(nav)) return nav;
  }
  return null;
}

function injectExplainButton() {
  const existing = document.getElementById(BUTTON_ID);

  // 1. Remove button if we navigated away from a PR
  if (!isPRPage()) {
    if (existing) existing.remove();
    return;
  }

  // 2. Find the currently visible PR tab bar
  const tabBar = getVisibleTabBar();
  if (!tabBar) return;

  // 3. If the button is already inside this visible tab bar, do nothing
  if (existing && tabBar.contains(existing)) return;
  if (existing) existing.remove();

  // 4. Create the button
  const button = document.createElement("button");
  button.id = BUTTON_ID;
  button.type = "button";
  button.textContent = " Explain PR";
  button.style.cssText = `
    background-color: #4f46e5;
    color: #ffffff;
    border: none;
    border-radius: 6px;
    padding: 5px 12px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    margin-left: auto;
    margin-right: 8px;
    align-self: center;
    white-space: nowrap;
    flex-shrink: 0;
  `;

  button.addEventListener("click", () => {
    if (!chrome.runtime?.id) {
      window.location.reload();
      return;
    }
    try{
      chrome.runtime.sendMessage({
      type: "EXPLAIN_PR",
      url: window.location.href,
      });
    }catch{
      window.location.reload();
    }
  });

  // 5. Lock flex layout and append to the right side of the tab bar
  tabBar.style.display = "flex";
  tabBar.style.alignItems = "center";
  tabBar.style.flexWrap = "nowrap";
  tabBar.appendChild(button);
}

// Run immediately
injectExplainButton();

// Re-run on Turbo SPA navigations and browser Back/Forward arrows
document.addEventListener("turbo:load", injectExplainButton);
document.addEventListener("turbo:render", injectExplainButton);
window.addEventListener("popstate", injectExplainButton);

// Observe <html> instead of <body> so the observer survives Turbo body swaps
const observer = new MutationObserver(() => {
  injectExplainButton();
});

observer.observe(document.documentElement, { childList: true, subtree: true });