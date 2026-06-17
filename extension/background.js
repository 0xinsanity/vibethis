chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyze') {
    analyzeWithClaude(request.pageData, request.apiKey)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function analyzeWithClaude(pageData, apiKey) {
  const prompt = `You are a developer productivity advisor. Analyze this website and give a verdict: should a developer pay for this product/service, or "vibe code" it themselves (build it with AI assistance like Claude/Cursor/Copilot in a few days)?

Website being analyzed:
- Title: ${pageData.title}
- URL: ${pageData.url}
- Description: ${pageData.description}
- Pricing found on page: ${pageData.pricing || 'None found'}
- Open source: ${pageData.isOpenSource ? 'Yes' : 'Unknown'}
- Has free plan: ${pageData.hasFreePlan ? 'Yes' : 'Unknown'}
- Key headings: ${pageData.headings.slice(0, 8).join(' | ')}
- Key features mentioned: ${pageData.features.slice(0, 8).join(' | ')}
- Page content sample: ${pageData.contentSummary.slice(0, 2500)}

MINDSET: You are evaluating from the perspective of a single developer using Claude/Cursor/Copilot plus the full OSS ecosystem. The bar for "vibe code it" is: can ONE developer get something genuinely useful working in a few days to 2 weeks? It does NOT need to be a pixel-perfect clone — just functionally good enough for personal or team use.

FRAMEWORK REALITY CHECK — these tools eliminate entire categories of "hard":
- Electron = desktop app with system tray, file access, audio APIs, auto-update, cross-platform (macOS + Windows) — all abstracted. NOT complex.
- React Native / Expo = iOS + Android from one JS codebase. Cross-platform mobile is NOT complex anymore.
- Whisper (local or API) = production-quality transcription in 10 lines of code
- System audio capture = BlackHole (macOS), VB-Cable (Windows) are one-install virtual audio drivers. Capturing mic + system audio is a few lines with Web Audio API or node packages.
- Vector search = pgvector, Chroma, or SQLite-vec — embed + search in an afternoon
- Calendar sync = google-auth-library + googleapis npm package — a few hundred lines
- LLM summarization = one Claude API call
- Auth = Clerk, Auth.js, better-auth — an hour to integrate
- SQLite = better-sqlite3 — trivial local persistence for personal tools

THE REAL REASONS TO PAY (rare):
1. The VALUE is the network/data, not the software — Stripe's fraud ML, LinkedIn's graph, Google Maps' data
2. You literally cannot run it yourself — global CDN scale, hardware, carrier integrations
3. Hard legal liability — PCI DSS (cards), HIPAA (health data with BAAs), actual compliance audits
4. The ecosystem IS the product — app stores, marketplaces, package registries

DO NOT mark as "pay" just because:
- It's cross-platform (Electron/RN handle this)
- It has audio/video (Web APIs + OSS handle this)
- It requires "polish" (Claude can generate polished UI)
- A big team built the original (doesn't mean you can't vibe a good-enough version)
- It has "ongoing maintenance" (every codebase does)
- The real product has more features than you'd build (you only need 80%)

"Vibe code it" = one developer + Claude + npm/PyPI gets something genuinely useful working within 1-14 days. Lean toward vibe code when in doubt — developers asking this question are capable and have AI help.

If this is not clearly a product/service page (e.g. it's a blog, news site, personal site), still give a verdict but note it in your reasoning.

BUILD PROMPT (only when verdict is "vibe_code"):
If the verdict is "vibe_code", also write a complete, in-depth build specification that the user can paste DIRECTLY into Claude Code (an agentic coding tool) to build the app with zero additional thinking required. If the verdict is "pay", set "buildPrompt" to null.

The buildPrompt must be a self-contained spec written AS AN INSTRUCTION TO CLAUDE CODE (second person, "Build me...", "You are building..."). It must be detailed enough that the user does not have to add anything. Include, using markdown formatting with headers:
- **What we're building**: 1-2 sentence summary of the clone and who it's for
- **Tech stack**: concrete, opinionated choices (exact frameworks, libraries, DB, styling) suited to the product. Prefer modern defaults (e.g. Next.js + TypeScript + Tailwind + SQLite/Postgres, or Electron/Expo for desktop/mobile, etc.). Name the specific OSS libraries that solve the hard parts.
- **Core features**: a numbered list of the MVP features (the 80% that delivers the value), each with a sentence of detail. Be specific to THIS product, not generic.
- **Data model**: the key entities/tables and their important fields
- **Architecture & key flows**: how the pieces fit together, important API routes or modules, and how any tricky part (auth, real-time, file handling, external APIs) should be approached with named libraries
- **UI/pages**: the screens/views to build and what's on each
- **Step-by-step build plan**: an ordered list of milestones so Claude Code builds it incrementally and runnably
- **Stretch goals**: a few optional features to add after the MVP works

Make it concrete and tailored to the specific product being analyzed — reference its actual features. Aim for 350-600 words. Use \n for newlines inside the JSON string.

Respond with ONLY valid JSON (no markdown, no code blocks around the whole thing, no explanation outside the JSON):
{
  "verdict": "pay" or "vibe_code",
  "confidence": <integer 0-100>,
  "headline": "<punchy 5-10 word verdict, start with action word>",
  "reasons": ["<specific reason 1>", "<specific reason 2>", "<specific reason 3>"],
  "timeToBuild": "<realistic estimate e.g. '2-3 days' or '6-8 weeks' or 'Not worth building'>",
  "complexity": "low" or "medium" or "high",
  "monthlyCost": "<found price like '$49/mo' or null>",
  "vibeScore": <integer 1-10 where 1=definitely pay, 10=definitely vibe code>,
  "summary": "<2-3 sentences explaining the verdict>",
  "appName": "<short name for the clone you'd build, e.g. 'OpenNotion'>",
  "buildPrompt": "<the full build spec as described above, or null if verdict is pay>"
}`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 2500,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    let errorMsg = `API error ${response.status}`;
    try {
      const errBody = await response.json();
      errorMsg = errBody.error?.message || errorMsg;
      if (response.status === 401) errorMsg = 'Invalid API key. Check your settings.';
      if (response.status === 429) errorMsg = 'Rate limit hit. Try again in a moment.';
    } catch {}
    throw new Error(errorMsg);
  }

  const data = await response.json();
  const text = (data.content[0]?.text || '').trim();

  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Could not parse AI response. Please try again.');
  }
}
