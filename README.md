# 🌟 Vibe Code It?

A Chrome extension that looks at any website and answers the question: **should I pay for this or just vibe code it?**

Powered by Claude (Anthropic). Open source. Bring your own API key.

## Install locally

### 1. Clone the repo

```bash
git clone https://github.com/0xinsanity/vibethis.git
cd vibethis
```

### 2. Generate the icons

```bash
python3 generate_icons.py
```

### 3. Load the extension in Chrome

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `extension/` folder from this repo

The 🌟 icon will appear in your toolbar.

### 4. Add your Anthropic API key

1. Click the 🌟 icon in your toolbar
2. Click **Set up API Key**
3. Paste your key (starts with `sk-ant-`)
4. Click **Save**

> Get a free API key at [console.anthropic.com](https://console.anthropic.com/settings/keys). Each analysis costs a fraction of a cent.

## How it works

1. Browse to any SaaS or product website
2. Click the extension icon
3. Get an instant verdict: **Pay for it** or **Vibe Code It** — with a confidence score, reasoning, and time-to-build estimate

The extension reads the page content and sends it to Claude, which evaluates whether the core functionality could realistically be built by one developer using AI tools and the OSS ecosystem in a few days.

## Project structure

```
extension/      Chrome extension (Manifest V3)
  manifest.json
  content.js      Extracts page info
  background.js   Calls Claude API
  popup.html/css/js  Verdict UI
  options.html/css/js  API key settings
  icons/          Generated PNGs

landing/        Marketing site
  index.html
  style.css
  script.js

generate_icons.py   Generates extension icons (no deps required)
```

## Contributing

PRs welcome. Open an issue first for anything substantial.

## License

MIT
