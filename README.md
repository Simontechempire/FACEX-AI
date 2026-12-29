# FACEX AI

**Intelligence Without Limits.**  
A FACELESS TECH product workspace configured for **https://facexai.com**.

## Run locally
1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env`.
3. Add at least one provider API key.
4. Run `npm start` and open http://localhost:3000.

## Deploy on Render
The repository includes a Render Blueprint. It configures the application defaults and prompts for the provider secrets. Add your actual API keys in the Render Environment tab; secret values are never committed to GitHub. Configure the custom domain and DNS separately.

## Workspace
- Overview dashboard with live API health and provider/model counts.
- Responsive navigation and AI chat interface.
- Model Hub showing the available FACEX routing profiles.
- Developer API page with endpoint and integration example.
- Settings page showing which provider keys are configured.
- Server-side integrations for Groq, Gemini and OpenRouter (additional adapters remain available in code).

## Default model
Groq uses `openai/gpt-oss-120b`. Other providers use their adapter's own default model unless explicitly configured for that provider.

## Model naming
FACEX-1, FACEX Reason, FACEX Code and FACEX Mini are routing profiles at this stage. They are not claims that proprietary FACEX foundation models have already been trained or deployed.

## Environment
See `.env.example`. Never commit real API keys.
