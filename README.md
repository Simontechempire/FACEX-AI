# FACEX AI

**Intelligence Without Limits.**  
A FACELESS TECH product workspace configured for **https://facexai.com**.

## Run locally
1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env`.
3. Add at least one provider API key (Groq, Gemini, OpenAI, Claude, or OpenRouter).
4. Run `npm start` and open http://localhost:3000.

No provider API key is sent to the browser. Chat requests are routed through the server.

## Deploy on Render
This repository includes `render.yaml`. Set your provider API key in the Render environment dashboard. Add the custom domain in Render and configure its DNS records with your DNS provider. The application is configured for facexai.com; DNS/domain ownership must be configured separately.

## Included
- Responsive AI chat workspace.
- Server-side routing for Groq, Gemini, OpenAI, Claude and OpenRouter.
- Health and model catalogue endpoints.
- Basic input validation, CORS allow-list and per-IP request throttling.
- SEO title, description, canonical URL, sitemap and robots policy.

## Model naming
FACEX-1, FACEX Reason, FACEX Code and FACEX Mini are product routing labels at this stage. They are not claims that proprietary FACEX foundation models have already been trained or deployed. Connect owned inference endpoints when those models are available.

## Environment
See `.env.example`. Never commit real API keys or service-role secrets.
