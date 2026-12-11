# Luqma build notes (for the next run)

## Run it
    cd ~/luqma && node server/index.js        # http://127.0.0.1:4173
    # dev affordances: /?dev=1 exposes window.__luqma and the test-photo strip

## Files
- config.json           app name, trial, prices (SAR/EGP), model ids, free-tier limits. One place.
- server/index.js       static + /api/config /api/health /api/samples /api/food /api/analyze
- server/providers/     one interface. gemini.js (needs GEMINI_API_KEY), demo.js (bundled test photos only)
- server/foods.js       72 Egyptian/Gulf/global dishes, Arabic + aliases, per-portion macros, search normalises Arabic
- server/prompt.js      the single prompt (Egyptian dialect, JSON out, confidence, portion from visual cues)
- public/theme/onyx-neon.css   ALL colours (36), type scale, radii, shadows. Swap this file to change look.
- public/styles.css     layout only, no literal colours
- public/app.js         views, state in localStorage key luqma.v1
- /tmp/shots.js         headless-chrome CDP screenshot driver (12 states -> /downloads/luqma-shots)

## Screenshots
    google-chrome --headless=new --remote-debugging-port=9333 --user-data-dir=/tmp/cdp1 --no-sandbox --disable-gpu about:blank &
    node /tmp/shots.js
  If the port changes, update PORT in /tmp/shots.js.

## Provider state (11 Dec 12:06 EET)
- Gemini: key exists (Google account larajak680), project luqma-app-517409, in ~/luqma/.env, UNUSED.
  Google blocks the free tier for this account: 403 "free tier is not available for this project".
  Do not delete the Cloud project; do not pay.
- OpenRouter: account EXISTS on larajak680@gmail.com (sign-in asks for a password for that email),
  but it is NOT usable yet:
    * verification email for the 2nd attempt was never sent: "Too many verification code requests"
    * the vault password was rejected twice at sign-in, field held all 20 chars. Likely cause: bulk
      value-set on a React form does not reach form state. Next time fill passwords with
      `form-input --mode keystrokes` (vault fill has no mode flag: type via vault fill then verify,
      or use the email-code path which needs no password at all).
  Vault entry: "OpenRouter (larajak680)" holds a password the site did not take.
  Plan: wait out Clerk's cooldown (~1h), sign in with "Email code" (read code from Gmail),
  then set a password from Settings and update the vault entry.
- Groq: ruled out, its free model list has no vision model.
- Hugging Face: account created (username aboroka169, email verified), Inference token "Luqma app" in .env as HF_TOKEN.
  Inference Providers return 402: "Purchase pre-paid credits to continue using Inference Providers.
  Alternatively, subscribe to PRO". Account is free, not Pro. Legacy api-inference endpoint is retired (no connection).
  So HF is NOT a no-card free vision provider any more. Do not retry.
- providers/openrouter.js also works for HF's OpenAI-compatible router if credits ever exist.

## Next
1. OpenRouter email code -> sign in -> Settings/Keys -> create key -> put in .env as OPENROUTER_API_KEY.
2. Add server/providers/openrouter.js (OpenAI-compatible /chat/completions, image_url data URI).
3. Run all 6 photos in public/test through the top 2 free vision models, score dish names + macros, pick.
4. Report model, free limits, 3 real results.

## APK plan (decided 11 Dec, main approved)
- Build on GitHub Actions (free runner has JDK17 + Android SDK; this box has only Java 11, no SDK).
- Repo under the connected GitHub account Aboroka169 (BEKA's account). gh CLI is NOT authenticated here;
  drive the repo through the `tools github` integration.
- Capacitor WebView wrapper around public/, workflow builds an APK and attaches it to a release asset,
  so he gets a link like he got BEKA.
- FIRST build is DEBUG-signed. No keystore yet.
- HARD RULE for later: the day a keystore is made, it goes straight into HIS private storage (Drive),
  never a sandbox working dir. A lost keystore means the app can never be updated under the same
  certificate - that is what happened with the last app.

## Cloudflare Workers AI (tested 11 Dec, free, no card)
- Account: larajak680@gmail.com, account id 303d21593efe364ba836d339f0b4275f, email verified.
- API token "Luqma vision" (Workers AI Read+Edit) in .env as CF_API_TOKEN; CF_ACCOUNT_ID alongside.
- Meta Llama community licence accepted once (needed before first call).
- Model @cf/meta/llama-3.2-11b-vision-instruct. Free allocation, no card.
- RESULT ON SIX DISHES: 1 of 6 correct (كشري). Falafel -> "كفتة بالخضار", Kabsa -> not identified,
  Mansaf -> "مقبلات مشوية", Molokheya -> "خليط خضار", Breakfast_in_Cairo -> refused to look at the image.
  Latency 3-13s. Verdict: free but not usable for Egyptian/Gulf dishes.
- cf-test.js runs the six photos; provider adapter NOT written because quality failed.

## Gemini free tier: confirmed refused (11 Dec, 14:44)
- AI Studio key created on larajak680@gmail.com, project BEKA (37228360632), named "luqma vision", no card needed.
- Key lives in .env as GEMINI_API_KEY. Every call returns 403:
  "The Gemini API free tier is not available for this project. To use the Gemini API, please set up billing to upgrade to the paid tier."
- Same refusal as project luqma-app-517409 earlier, so it is the account, not one project.
- Note: the cloud browser default profile is signed in to aistudio as a57342624@gmail.com (off-limits); config-b is larajak680.

## Push method (standing rule from main, 11 Dec 18:29)
- No deploy key, no long-lived token, nothing to set up for Ahmed.
- To push: open github.com/settings/personal-access-tokens/new in the saved browser (config-b is the
  signed-in profile; config-h is NOT signed in), clear sudo by "Send a code via email" and reading the
  code from larajak680@gmail.com (his connected Gmail, the only mailbox allowed), mint a fine-grained
  token (7 days, repo Aboroka169/luqma only, Contents read/write, Metadata read-only), push, then
  delete the token in the same session and confirm it returns 401.
- Never ask him for a code, never read another mailbox, never keep the code anywhere.
- If sudo asks for a password instead of a code: stop and report.
- Push command: git -c credential.helper= push "https://Aboroka169:<TOKEN>@github.com/Aboroka169/luqma.git" main
