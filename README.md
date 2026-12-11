# InterviewSpace AI — AI interview practice

A simple interview workflow starts on the homepage at http://127.0.0.1:8796:

1. Choose a role, business domain, programming language and target company.
2. Practise with a Gemini interviewer by text or reviewed on-device voice dictation.
3. After the Basic AI-powered job interview, choose whether to subscribe and continue.

The interface uses a shared navy, blue-grey and silver theme matching Nova’s portrait, across interview setup, conversation, checkout and subscriber resources. The theme is defined in `dist/theme.css`.

Nova is the named AI interviewer, with a bundled photorealistic AI portrait on setup and conversation screens. Both its label and interviewer instructions identify it as AI. The portrait is served locally without an external image request.

Interview setup offers 35 IT roles grouped into software engineering, architecture/leadership, quality engineering, data/AI, cloud/operations, cybersecurity, and product/design/delivery. Its 18 business domains describe industries such as banking, insurance, healthcare, retail, telecoms, manufacturing and public services. Technical specialisms are represented by roles. Each choice supplies relevant context to the AI interviewer; the separate learning/coding catalogue retains its stated content coverage. Older Ecommerce, AI, Cloud and Data Engineering domain selections are mapped to the matching current business sector.

My track, Progress, roadmaps and broad catalogue navigation are removed from the public interface. Previous study data and code drafts are preserved. Old dashboard routes return to the interview homepage.

## Subscription

**InterviewSpace AI Pro: £9.99 GBP per month**, renewing until cancelled. Stripe hosted Checkout collects payment details. The application collects name, email and explicit agreement to monthly renewal; it never accepts card numbers or CVC.

A verified active subscription unlocks unlimited AI interview practice and the learning/coding library. Free and paid turns use the same moderated server boundary; the browser receives no direct Gemini Live token. Paid interviews continue past five questions until the candidate requests feedback. One current subscriber conversation is retained per account, and concurrent requests and shared capacity remain bounded. Basic includes one AI-powered job interview per authenticated account (one browser workspace locally). Its internal 30-minute wall-clock limit starts when the first question is successfully saved; pausing, reloads and retries do not extend it. The server checks expiry before and after provider calls and on help/speech routes. Finishing early consumes the interview; a bounded final feedback request is permitted at expiry. Free users receive no reusable Live API token. Repeating a question, pausing, resuming and retrying an already accepted answer do not consume another question. Finish & get feedback completes the Basic interview before the optional Pro subscription action. Existing five-minute trial records remain as historical cost accounting; they do not consume the new question allowance.

`/library.html` and its lesson/question payloads require an active subscription on the server. The library contains the existing 23 Java data-structures lessons, 24 assessed Java exercises and existing manual practice in the other languages. Content coverage varies by domain/language and is labelled. No My track or Progress navigation is added to the subscriber library.

Stripe returns and signed webhooks verify the customer, order, configured recurring price, payment and subscription status. A success URL alone grants nothing. Repeated fulfillment is idempotent. Pending verification suppresses another subscription form, and an open checkout is reused to reduce duplicate subscriptions. Cancellation at period end keeps access through the paid period; cancelled, paused or overdue subscriptions lose access when verified. Subscription management uses Stripe's billing portal.

## Local setup

The site starts independently of the isolated code runner. If the local sandbox self-test fails, the interview and study pages remain available while code execution is reported unavailable; do not bypass the sandbox. Check `http://127.0.0.1:8796/api/runtimes` for the current runtime status.

```sh
npm ci --cache /private/tmp/prepspace-npm-cache
npm run build
python3 -B server/local_server.py --port 8796
```

Set server configuration only in the ignored project `.env`:

```dotenv
GEMINI_API_KEY=<server key>
GEMINI_STUDIO_ENABLED=true
GEMINI_LIVE_MODEL=gemini-3.8-live
STRIPE_SECRET_KEY=<Stripe test secret key>
STRIPE_PRICE_ID=<active GBP 9.99 monthly recurring Price ID>
STRIPE_WEBHOOK_SECRET=<Stripe signing secret>
BILLING_ENABLED=true
PUBLIC_BASE_URL=http://127.0.0.1:8796
```

Create the recurring Price and enable Stripe's customer portal in the Stripe Dashboard. For local test webhook delivery, run `stripe listen --forward-to http://127.0.0.1:8796/api/billing/webhook` and use its signing secret. Restart InterviewSpace AI after configuration changes. Live Stripe keys are deliberately disabled for loopback previews. A future live deployment needs its own HTTPS base URL, runtime secrets, database migrations and working webhook endpoint.

**Stripe is not yet configured in the local environment, so checkout is currently disabled and no payment has been taken.** The source and hosted Worker are prepared, not published or deployed. Never expose the loopback Mac code runner publicly.

## Privacy and verification

The permanent Gemini and Stripe keys remain server-side. Free and subscriber interviews use Gemini 3.5 Flash-Lite with structured responses, after consent and deterministic content checks. Raw audio uploads and direct Live sessions are no longer used. Optional voice input requires installed on-device English transcription and explicit review/send of the editable text; unsupported browsers require typed input. Interview questions, explanations and illustrative answers are spoken with the browser Web Speech API by default, using an English UK or US voice where available. Device and browser voice availability varies; speech may be local or use vendor processing according to device settings. Written text remains available if synthesis is unsupported or fails.

`hosted/content-moderation.mjs` blocks detected abuse/threats and common confidential-data patterns before interview processing, and checks model output before storage, display and speech. Company queries are checked before Wikidata traffic. Rejections return broad categories without echoing detected content, do not consume a question and preserve the editable draft. Checks primarily cover English and common credential/PII/financial patterns; they do not guarantee detection of every secret or confidential business fact. Use fictional placeholders. See the public Privacy page for processing and limitations.

Interview settings, counters, the current question and latest feedback are saved privately for resumption; submitted answer text and raw audio are not stored as interview records. Transcript remains in page memory; checkout can keep recent context in tab-scoped session storage for up to one hour, cleared on resume/discard. Billing name/email are private records, not sent to the interviewer. Exports and deletion include current subscriber interview state. Active subscriptions must be scheduled to cancel before account deletion.

```sh
npm run check
npm run build
```

Tests cover payment ownership, exact price, signed webhooks, cancellation, repeat fulfillment, private resource access, one-interview entitlement and fixed-deadline enforcement, retries, rejected raw audio, moderated subscriber turns, local-only dictation, blocked-input/output handling, account switching and compiler boundaries. A real synthetic Gemini check completed the free five-question flow with typed and generated voice answers, feedback after the fifth answer, and no sixth question. Temporary provider errors were also observed and preserved the allowance. That was historical transport verification; direct Live transport has since been replaced with moderated server turns. The moderation release passed 227 automated checks, a successful fictional Gemini request with provider safety settings, and local HTTP 422 checks for abuse and confidential data. Live Stripe checkout, webhook delivery and the customer portal await test credentials; no simulated result is presented as a real payment. Hardware microphone/speaker and hosted identity still require hands-on verification.

See [subscription operations](docs/SUBSCRIPTIONS.md). Earlier learning/progress design documents are historical; they do not describe the current public navigation. CodeMirror/TypeScript and SDK licenses remain bundled.

The homepage offers free and paid AI mock session cards inside Meet Nova. The free button is associated with the settings form, including its required consent. The public `/privacy.html` page describes the current local data handling and links to provider notices; it does not assert a configured public operator/contact or production retention policy.

Target company offers optional, debounced Wikidata suggestions after three characters. Searches run directly from the browser with no credentials or interview answers, use an identifying API user agent, and keep bounded caches only in page memory. Suggestions use English business descriptions plus bounded company-class ancestry checks; incomplete classifications can omit companies. Manual entry always remains available, including during provider outages. The public Privacy page describes this processing.

While on-device dictation is active, a speech-activity indicator responds to the browser's speech start/end events. It is not an amplitude or emotion measurement. There is no cloud recognition fallback. Tests cover local-only enforcement, missing language packs and cancellation before recognition starts. Hardware microphone testing remains outstanding.

Interview Studio reads questions aloud by default. Provide Explanation describes the approach; Provide Answer supplies an illustrative response. Both preserve the active question and are labelled as AI assistance. Stop voice cancels playback, for the current spoken response. Free assistance is cached with the active question, cleared when it advances, and removed by workspace deletion. Speech audio is kept only in browser memory; API keys stay server-side. Verified with real Gemini help and WAV generation in a separate synthetic workspace, plus UI checks with mocked playback; hardware speaker/microphone behaviour was not recorded or verified in this change.

Nova now uses a brief acknowledgement grounded in the candidate’s actual previous answer before a connected follow-up. Uncertain answers stay on the same scenario with a smaller question; incorrect answers are not automatically praised. Spoken question numbers and repeated introductions are discouraged. The bridge and question are generated together and voiced as one turn, so the five-question accounting is unchanged. The same conversational guidance applies to moderated subscriber sessions and free turns. Verified with live synthetic concrete/uncertain answers and generated AI speech; the 171-test suite passed.

## Basic and Pro plans

The public `#/plans` page compares Basic (£0) and Pro (£9.99/month). Basic includes one AI-powered job interview and three successful ATS resume reviews per account. Pro includes unlimited monthly interviews and resume reviews, plus full learning resources, coding lab and question bank. Subscription verification and brief request/concurrency limits still apply. Voice input requires on-device transcription and review, with typed input available.

`#/resume-review` accepts anonymised pasted text and an optional job description. The shared trusted review handler enforces three Basic successes independently of Pro usage, blocks detected confidential data/abuse, and withholds unsafe or malformed output. It does not score or simulate a vendor ATS and cannot inspect a PDF/DOCX layout from pasted text. Input and feedback stay in tab memory; the database stores only owner-scoped request metadata. Apply additive migration `0005_resume_review_allowances` before a hosted update. The local schema bootstrap creates it automatically.

## Common and company-specific question banks

`#/questions` is the common bank and is available on Basic and Pro, including anonymous public reading. It contains 36 original questions across all five rounds, with suggested answers, key points and follow-up prompts. `#/questions?scope=company` is the Pro bank, initially containing 28 original practice questions across SMBC, JPMorgan Chase, HSBC, Goldman Sachs, Amazon, Microsoft and Google. Company collections are representative preparation, not reported or verified employer interview questions.

`content/question-banks.json` remains server-side. `/api/question-bank?scope=common` returns only common questions and public company metadata. Company-scope requests verify the current subscription before returning question content; Basic users get HTTP 402 and an upgrade prompt. The local Python bridge and hosted Worker use the same handler. Filters cover role, round, language and company, with search kept in page memory. Reading the bank does not call Gemini or consume an interview/resume allowance. The coding lab and full learning library remain Pro resources.


## Remotion interviewer prototype

`video-studio/` is an isolated Remotion project used only to generate reusable, silent 720p H.264 clips. Run `npm install --prefix video-studio`, `cd video-studio && npm run preview`, or `npm run render` from that directory. The render script writes six five-second state clips and a manifest to `dist/assets/interviewer/nova/`; the website uses normal HTML video and browser speech, not a Remotion Player or rendering service. The current source is a still portrait with gentle camera framing movement; it does not animate facial expression or lip-sync. Obtain properly licensed, consented source video before producing authentic idle/listening/speaking footage. The website falls back to its poster if video playback is unavailable and disables movement for reduced-motion preferences.

The six current silent clips total about 2.2 MB. A fresh interview may fetch up to that amount; 10,000 uncached interviews would be roughly 22 GB of transfer. This is an upper planning estimate before browser caching, and the production host may charge for egress. Browser/OS speech adds no per-minute application API fee.
