# FACEX AI

**Intelligence Without Limits.**  
A FACELESS TECH AI workspace.

## Live application
https://facex-ai.onrender.com

## Run locally
1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env`.
3. Add at least one provider API key.
4. Run `npm install`, then `npm start`.
5. Open http://localhost:3000.

## Deploy on Render
The repository includes a Render Blueprint. Render supplies the listening port automatically. Add your provider API keys in the Render Environment tab; never commit secret values to GitHub. The immediate app URL is the Render service URL above. A custom domain can be connected later after DNS is configured.

## Workspace features
- Large responsive ChatGPT-style chat workspace.
- Copy response, positive/negative feedback, read aloud, and share actions.
- URL links in messages open in a new browser tab.
- Upload images, audio, video, PDFs, ZIP archives and supported text files directly in chat (up to 6 files, 18 MB each).
- Images/audio/video/PDF content is passed to Gemini multimodal input; recent attachments remain available for follow-up turns in the current browser session.
- ZIP archive entry inspection with detection of known WhatsApp backup/export paths; supported text formats are extracted for AI discussion.
- Gemini URL Context and Google Search tools are enabled for public URL retrieval and web-grounded answers.
- Overview, Model Hub, Developer API and provider settings pages.
- Server-side provider integrations for Groq, Gemini and OpenRouter.

## File-analysis limits
ZIP entry names are inspected without extracting files to disk. The scan can identify known WhatsApp-related database, backup, media and export paths if those paths exist in the archive. It cannot prove that WhatsApp is installed on a device or decrypt protected backups.

Text-based supported files are partially extracted. PDF text extraction is not currently enabled. Media interpretation depends on Gemini model support, MIME type, request limits and the user's API key quota. Public URLs may still fail when blocked by login, robots restrictions or unavailable pages. The UI must not describe those metadata checks as full media understanding.

## AI providers
- Groq default: `openai/gpt-oss-120b`
- Gemini default: `gemini-3.5-flash-lite` through Google's Interactions API.
- OpenRouter uses its configured adapter default.

Gemini model availability and quotas depend on the Google AI Studio project and API key. Switching to the current model does not guarantee that a given key has access or quota.

## Model naming
FACEX 1, FACEX Reason, FACEX Code and FACEX Mini are routing profiles powered by connected providers. They are not claims that proprietary FACEX foundation models have already been trained or deployed.

## Environment
See `.env.example`. Required secret variables are provider keys. Never commit real API keys.
