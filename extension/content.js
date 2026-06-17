if (!window.__vibeCodeItInjected) {
  window.__vibeCodeItInjected = true;

  function extractPageData() {
    const title = document.title;
    const url = window.location.href;
    const hostname = window.location.hostname;

    const metaDesc =
      document.querySelector('meta[name="description"]')?.content ||
      document.querySelector('meta[property="og:description"]')?.content ||
      document.querySelector('meta[name="twitter:description"]')?.content ||
      '';

    const ogTitle =
      document.querySelector('meta[property="og:title"]')?.content || '';

    // Grab pricing-related text
    const pricingChunks = [];
    const pricingSelectors = [
      '[class*="price"]', '[class*="pricing"]', '[class*="plan"]',
      '[class*="tier"]', '[class*="billing"]', '[class*="subscribe"]',
      '[id*="price"]', '[id*="pricing"]', '[id*="plan"]',
    ];
    pricingSelectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        const text = el.innerText?.trim();
        if (text && text.length < 600 && text.length > 2) {
          pricingChunks.push(text.slice(0, 200));
        }
      });
    });

    const bodyText = document.body.innerText || '';

    // Find dollar amounts
    const priceMatches = bodyText.match(
      /\$[\d,]+(?:\.\d{2})?(?:\s*\/\s*(?:mo(?:nth)?|yr|year|user|seat))?/gi
    ) || [];

    // Feature-like content
    const featureChunks = [];
    ['[class*="feature"]', '[class*="benefit"]', '[class*="highlight"]'].forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        const text = el.innerText?.trim();
        if (text && text.length > 5 && text.length < 300) featureChunks.push(text);
      });
    });

    // H2/H3 headings often describe key value props
    const headings = [];
    document.querySelectorAll('h1, h2, h3').forEach(el => {
      const text = el.innerText?.trim();
      if (text && text.length > 3 && text.length < 150) headings.push(text);
    });

    const isOpenSource = /open[\s-]?source|github\.com|oss\b/i.test(bodyText);
    const hasFreePlan = /free\s*(tier|plan|forever|always)|always\s*free/i.test(bodyText);
    const isSaaS = /saas|software as a service|cloud|subscription/i.test(bodyText);

    const contentSummary = bodyText.replace(/\s+/g, ' ').trim().slice(0, 3000);

    return {
      title: ogTitle || title,
      url,
      hostname,
      description: metaDesc,
      pricing: [...new Set([...priceMatches, ...pricingChunks.slice(0, 6)])].join(' | ').slice(0, 800),
      features: [...new Set(featureChunks)].slice(0, 15),
      headings: [...new Set(headings)].slice(0, 12),
      contentSummary,
      isOpenSource,
      hasFreePlan,
      isSaaS,
    };
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'extractPageData') {
      try {
        sendResponse(extractPageData());
      } catch (e) {
        sendResponse({ error: e.message });
      }
    }
    return true;
  });
}
