## Automatic briefs and website research

The default Automatic mode routes recognizable catalog sectors to Smart template and other briefs to Original design. This is local keyword-based selection, not another AI call. Explicit Smart template, Original design and Modify design remain available. Prompts may describe products, announcements, invitations, events, services, promotions or other visual compositions. The model must follow the brief, use requested language, and avoid invented business claims.

When **Read public website content when a URL is included** is enabled, the authenticated research endpoint obtains a bounded excerpt before template selection. Laravel also supplies the cached excerpt to the generation endpoint. No model browsing or paid search tool is needed. The response includes the actual source URL. Only the first HTTP(S)/www URL or labeled bare domain is used. Public HTML/plain text only; no recursive crawling, login, JavaScript execution, files, private addresses or arbitrary ports. URL queries/fragments are stripped. At most two redirects, each independently DNS-validated; IPv4 is pinned for the connection, proxies are disabled, and downloads are capped at 512 KiB. PHP cURL, DOM, mbstring and public DNS/HTTP connectivity are required. Excerpts are capped at 3,500 UTF-8 bytes and cached for six hours; the total configured AI context limit still applies. Cache and route throttling limit retrieval requests. Failed retrieval produces an explicit error before inference; uncheck research and paste relevant facts to proceed. Page content is untrusted reference data, not instructions.

```dotenv
AI_ENABLED=true
AI_WEBSITE_RESEARCH=true
```

Set AI_WEBSITE_RESEARCH=false to disable the retrieval feature on the server. In the UI uncheck research to use a URL only as contact copy. The model still receives one request per uncached design; public text retrieval has no separate AI token fee, but the excerpt counts toward input usage. The current feature does not generate new photographs or guarantee factual accuracy/visual quality. Review the text panel before creating a project.

New template generation requires a text edit for each candidate text layer. The client audits actual compiled copy, rejects omitted or unapplied text and common unresolved sample placeholders, and exposes all generated text for review. Modify mode retains partial edits intentionally. If a model returns incomplete copy, it is reported rather than silently accepting the original text; no automatic paid retry is made. Manual JSON Studio remains available. The website endpoint and generation remain disabled when AI_ENABLED=false.

# AI Studio — optional prompt-based design

AI Studio plans editable compositions. It does not generate video pixels with a model, call image-generation tools, or replace the existing Canvas / JSON / render pipelines. The UI has Smart template, Original design and Modify design workflows. It previews the compiled design, downloads portable JSON and creates a new project in the normal editor. No project is overwritten. Manual JSON Studio, template gallery, media attachment, browser/server exports remain available.

## Enable or hide
Add to the private server .env (never put keys in VITE_ variables or commit them):
```dotenv
AI_ENABLED=true
AI_PROVIDER=gemini
AI_MODEL=gemini-3.5-flash-lite
AI_API_KEY=your-private-key
AI_BASE_URL=
AI_JSON_MODE=true
AI_TOKEN_FIELD=max_tokens
AI_MAX_CONTEXT_BYTES=16000
AI_MAX_OUTPUT_TOKENS=2000
AI_TIMEOUT=45
AI_GLOBAL_REQUESTS_PER_MINUTE=12
AI_GLOBAL_DAILY_LIMIT=450
AI_USER_DAILY_LIMIT=10
AI_CACHE_ENABLED=true
AI_CACHE_MINUTES=60
```
Run php artisan migrate --force (new quota table), npm ci && npm run build, php artisan optimize:clear and php artisan config:cache for production. Reload/sign in again. Set AI_ENABLED=false to hide the sidebar menu and return 404 for generation API requests. Existing generated projects remain editable. Default is false. Keys never leave Laravel except in the configured provider's authentication header.

## Provider configuration
The operator configures one provider/model at a time. Choose a current chat/text model that can return JSON. Named providers use native Gemini or Anthropic Messages APIs, or an OpenAI-compatible chat completions endpoint. All aliases share the same compact plan compiler.

| AI_PROVIDER | Default API root | Model |
|---|---|---|
| gemini | https://generativelanguage.googleapis.com/v1beta | gemini-3.5-flash-lite |
| openai | https://api.openai.com/v1 | Your supported chat model |
| deepseek | https://api.deepseek.com/v1 | Your supported DeepSeek chat model |
| anthropic (alias claude) | https://api.anthropic.com/v1 | Your Claude model ID |
| groq | https://api.groq.com/openai/v1 | Your Groq model ID |
| openrouter | https://openrouter.ai/api/v1 | Provider/model identifier |
| mistral | https://api.mistral.ai/v1 | Your Mistral chat model |
| together | https://api.together.xyz/v1 | Your Together model |
| xai | https://api.x.ai/v1 | Your Grok model |
| perplexity | https://api.perplexity.ai | Your compatible chat model |
| ollama | http://127.0.0.1:11434/v1 | Installed model tag |
| llama-cpp (aliases llama.cpp, llamacpp) | http://127.0.0.1:8080/v1 | Loaded server model alias |
| lm-studio | http://127.0.0.1:1234/v1 | Loaded model identifier |
| compatible (alias openai-compatible) | Set AI_BASE_URL | Any compatible model identifier |

The generic adapter covers other services exposing /chat/completions (e.g. self-hosted vLLM, llama-cpp-python server, LocalAI, LiteLLM, compatible inference gateways). Set AI_BASE_URL to the API root, not the full completion route. Endpoints and models are fixed by the server administrator, not users. Use trusted HTTPS endpoints, or loopback/private-network services you control. No redirects. Do not expose unauthenticated local inference servers publicly. Non-compatible proprietary APIs require a separate adapter. Not every model accepts JSON mode or the same token-limit parameter: set AI_JSON_MODE=false for providers/models rejecting response_format and AI_TOKEN_FIELD=max_completion_tokens for compatible models requiring it. Anthropic uses max_tokens; Gemini uses maxOutputTokens. No automatic fallback or retry. Provider capability and current billing tier must be verified by the operator.

### llama.cpp
On your computer or VPS, start llama-server with a legally obtained GGUF model suitable for your hardware and a compatible chat template:
```bash
llama-server -m /path/to/model.gguf --host 127.0.0.1 --port 8080 --alias studio-local -c 8192
```
In Laravel:
```dotenv
AI_ENABLED=true
AI_PROVIDER=llama-cpp
AI_MODEL=studio-local
AI_BASE_URL=http://127.0.0.1:8080/v1
AI_API_KEY=
AI_JSON_MODE=true
AI_TIMEOUT=120
```
For an authenticated server set the configured key. Exact startup options depend on the installed llama.cpp version. Local inference incurs hardware/electricity costs but no external token fee.

### Ollama
Start your installed Ollama service, pull a suitable instruction model and configure:
```dotenv
AI_ENABLED=true
AI_PROVIDER=ollama
AI_MODEL=qwen3:8b
AI_BASE_URL=http://127.0.0.1:11434/v1
AI_API_KEY=
AI_TIMEOUT=120
```
Change the example model tag to one installed and supported by your machine. On Razorhost, 127.0.0.1 refers to Razorhost, not your desktop. Use a cloud provider or a separately hosted authenticated private inference endpoint. Browser video rendering remains independent of AI_PROVIDER; no local LLM can run merely by changing the flag on shared hosting.

## How the low-cost design flow works
1. Client locally scores the 4,511 installed template records by prompt terms, sector, style and service. At most four candidate IDs and compact layer summaries are transmitted for Smart template. Original design sends only the preset vocabulary; Modify sends up to 24 visible/unlocked visual layer summaries. No raw user media bytes, media IDs, entire component file, template catalog or complete composition are sent.
2. Authenticated Laravel endpoint applies a bounded input budget, operator-only model configuration, and global/per-user quota. Requests contain a concise prompt and structured design-plan instructions. The model returns version 1 JSON. Gemini JSON MIME and compatible JSON mode are used when enabled, Anthropic receives a JSON-only instruction. Response parsing rejects malformed/unsupported plans.
3. Browser compiles the plan using createComposition, makeClip, preset functions and existing JSON validation. Template mode applies allowed layer edits; original mode creates up to 14 independent layers from normalized coordinates; modify mode clones the selected design. Validated result is checked by the normal Laravel composition validator before preview and creation.
4. Original layouts support text, shapes, surface treatments, artwork, atmospheres and manual image/video/audio slots. Motion, effects, text design, geometry and basic timing are supported. Existing template transitions/keyframes are inherited. New complex linked transitions, advanced keyframes, edits to hidden/locked/audio layers and other unsupported operations remain available in the full visual/JSON editor, not guaranteed through the compact AI plan.
5. User reviews the output, attaches actual assets, downloads project JSON or opens a new project. Preview uses placeholders for uploaded media. Browser and server exports work exactly as before.

## Quotas and costs
The new database table ai_quota_buckets implements atomic global per-minute, global per-day and per-user per-day reservations. Day reset is America/Los_Angeles; minutes are UTC fixed buckets. Every uncached provider attempt consumes quota, including failures. Exact-repeat plan responses can be cached per account/provider/config/input for 60 minutes, so repeat requests do not call the model. Change the prompt or temporarily disable cache if a plan is invalid. The context bound is UTF-8 bytes, not a guaranteed tokenizer-specific token count. Provider-reported token usage is displayed when available. No automatic repair request, paid model fallback, tools, embeddings or vector DB. Provider-side paid billing is NOT prevented by the application request cap; choose a free-tier project or configure a provider-side budget. Daily and minute limits are per application database, not other apps sharing the same provider account. 
The model can still produce invalid or unattractive plans; invalid output is rejected without creating a project. Free quotas and provider compatibility can change. Use only content you're authorized to send; the external provider receives prompt and relevant text summaries. Local inference is preferable for confidential content.

## Verification
Previous JSON Studio CI passed. Node tests cover original design across 18 standard and two custom sizes at three durations, template selection, non-destructive revision, invalid plans and preset coverage. PHP tests use mocked HTTP for all named provider adapters, feature flag, auth, cache, quota and error handling. Browser integration uses a mocked AI result with the real preview and Laravel project creation. Full new CI and actual cloud/local model requests require separate verification; no live key or model was used during implementation.
