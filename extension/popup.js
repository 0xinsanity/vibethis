const LOADING_MESSAGES = [
  'Consulting the vibe oracle...',
  'Calculating build complexity...',
  'Checking the feature surface...',
  'Running a vibe assessment...',
  'Estimating your weekend hours...',
  'Asking Claude what it thinks...',
  'Scanning for hidden complexity...',
];

let loadingInterval = null;
let currentBuildPrompt = null;

// ─── State transitions ─────────────────────────────────────────────────────

function showState(id) {
  document.querySelectorAll('.state').forEach(el => el.classList.add('hidden'));
  document.getElementById(`${id}-state`).classList.remove('hidden');
}

function startLoadingMessages() {
  let i = 0;
  const el = document.getElementById('loading-message');
  el.textContent = LOADING_MESSAGES[0];
  loadingInterval = setInterval(() => {
    i = (i + 1) % LOADING_MESSAGES.length;
    el.textContent = LOADING_MESSAGES[i];
  }, 2000);
}

function stopLoadingMessages() {
  if (loadingInterval) { clearInterval(loadingInterval); loadingInterval = null; }
}

// ─── Render result ─────────────────────────────────────────────────────────

function showResult(data) {
  stopLoadingMessages();

  const isVibeCode = data.verdict === 'vibe_code';
  const state = document.getElementById('result-state');
  state.dataset.verdict = data.verdict;

  document.getElementById('verdict-emoji').textContent = isVibeCode ? '⚡' : '💸';
  document.getElementById('verdict-label').textContent = isVibeCode ? 'Vibe Code It' : 'Just Pay For It';
  document.getElementById('verdict-confidence').textContent = `${data.confidence}% confident`;
  document.getElementById('result-headline').textContent = data.headline || '';

  // Vibe meter: vibeScore 1–10 maps to 0–100%
  const pct = Math.round(((data.vibeScore || 5) - 1) / 9 * 100);
  setTimeout(() => {
    document.getElementById('meter-fill').style.width = `${pct}%`;
    document.getElementById('meter-thumb').style.left = `${pct}%`;
  }, 80);

  // Reasons
  const list = document.getElementById('reasons-list');
  list.innerHTML = '';
  (data.reasons || []).slice(0, 3).forEach(reason => {
    const li = document.createElement('li');
    li.textContent = reason;
    list.appendChild(li);
  });

  // Meta chips
  const timeEl = document.getElementById('meta-time');
  const compEl = document.getElementById('meta-complexity');
  const costEl = document.getElementById('meta-cost');

  timeEl.textContent = data.timeToBuild ? `⏱ ${data.timeToBuild}` : '';
  compEl.textContent = data.complexity ? `📊 ${capitalize(data.complexity)} complexity` : '';
  costEl.textContent = data.monthlyCost ? `💰 ${data.monthlyCost}` : '';

  document.getElementById('result-summary').textContent = data.summary || '';

  // Build prompt section — only for vibe_code verdicts with a spec
  const buildSection = document.getElementById('build-section');
  if (isVibeCode && data.buildPrompt) {
    currentBuildPrompt = data.buildPrompt;
    document.getElementById('build-appname').textContent = data.appName || 'your clone';
    document.getElementById('build-prompt-text').textContent = data.buildPrompt;
    // reset copy button state
    const btn = document.getElementById('copy-prompt-btn');
    btn.classList.remove('copied');
    btn.querySelector('.copy-label').textContent = 'Copy build prompt';
    btn.querySelector('.copy-icon').textContent = '📋';
    document.getElementById('build-preview').open = false;
    buildSection.classList.remove('hidden');
  } else {
    currentBuildPrompt = null;
    buildSection.classList.add('hidden');
  }

  showState('result');
}

function showError(msg) {
  stopLoadingMessages();
  document.getElementById('error-message').textContent = msg || 'An unexpected error occurred.';
  showState('error');
}

function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

// ─── Analysis ─────────────────────────────────────────────────────────────

async function runAnalysis() {
  showState('loading');
  startLoadingMessages();

  try {
    const { apiKey } = await chrome.storage.sync.get('apiKey');
    if (!apiKey) {
      stopLoadingMessages();
      showState('setup');
      return;
    }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab?.id || tab.url?.startsWith('chrome://') || tab.url?.startsWith('chrome-extension://') || tab.url?.startsWith('about:')) {
      throw new Error("Can't analyze this page. Navigate to a regular website and try again.");
    }

    // Inject content script (idempotent due to guard in content.js)
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js'],
      });
    } catch (e) {
      throw new Error("Couldn't access this page. Try reloading it first.");
    }

    // Small delay to ensure the script is ready
    await new Promise(r => setTimeout(r, 100));

    // Extract page data
    const pageData = await new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tab.id, { action: 'extractPageData' }, response => {
        if (chrome.runtime.lastError) {
          reject(new Error("Couldn't read this page. Try reloading it."));
        } else if (response?.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });
    });

    // Call Claude API via background worker
    const result = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ action: 'analyze', pageData, apiKey }, response => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else if (response?.success) {
          resolve(response.data);
        } else {
          reject(new Error(response?.error || 'Analysis failed'));
        }
      });
    });

    showResult(result);

  } catch (err) {
    showError(err.message);
  }
}

// ─── Event listeners ───────────────────────────────────────────────────────

document.getElementById('open-options').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

document.getElementById('copy-prompt-btn').addEventListener('click', async () => {
  if (!currentBuildPrompt) return;
  const btn = document.getElementById('copy-prompt-btn');
  const label = btn.querySelector('.copy-label');
  const icon = btn.querySelector('.copy-icon');
  try {
    await navigator.clipboard.writeText(currentBuildPrompt);
    btn.classList.add('copied');
    icon.textContent = '✓';
    label.textContent = 'Copied! Paste into Claude Code';
    setTimeout(() => {
      btn.classList.remove('copied');
      icon.textContent = '📋';
      label.textContent = 'Copy build prompt';
    }, 2500);
  } catch {
    label.textContent = 'Press Ctrl+C to copy';
    const range = document.createRange();
    range.selectNodeContents(document.getElementById('build-prompt-text'));
    document.getElementById('build-preview').open = true;
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
});

document.getElementById('reanalyze-btn').addEventListener('click', () => {
  runAnalysis();
});

document.getElementById('settings-btn').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

document.getElementById('retry-btn').addEventListener('click', () => {
  runAnalysis();
});

document.getElementById('error-settings-btn').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

// ─── Boot ─────────────────────────────────────────────────────────────────

(async () => {
  const { apiKey } = await chrome.storage.sync.get('apiKey');
  if (!apiKey) {
    showState('setup');
  } else {
    runAnalysis();
  }
})();
