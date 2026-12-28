<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# （`packages/social-ops`）

> ****：✅ v0.1 （2026-09-08）· 54  ·  X / IG / YouTube / TikTok / Reddit 
> ****：owner 「 Cuddler  agent ：Cuddler 、；CreatorX 、、」
> ****：Cuddler  `docs/design_social_ops_joint_build.md`（、、、）·  [`PLUGIN_API_v0.md`](PLUGIN_API_v0.md)（agent ）· [`ROADMAP.md`](ROADMAP.md) Phase C / G

---

## 0. TL;DR

1. ****：`packages/social-ops`（npm  `@CreatorX/social-ops`）。** `process.env`、、**——，。（`social-ops-capabilities.test.js` ）。
2. **12 **：X · Instagram · Discord · Reddit · YouTube · TikTok ·  ·  ·  · B  ·  · 。 `publishMode`：`api_direct`（）/ `api_draft`（，：）/ `manual_package`（ API，：、；Reddit  2026-11 ，）。
3. ****：`server/publish/oauth.js`  X / IG / YouTube / TikTok / Reddit  `publish*` （`legacyResult()` ）， 679  +  54 。
4. ****（ §2）： ✅ ·  ✅（ 7:1 +  + ）· EDM ✅（ +  ESP + ）· **bot  /  /  DM  ✗**， `REFUSALS`  manifest 。
5. **（Cuddler）**：、OAuth 、、Cloud Scheduler 、。`manifest().hostResponsibilities` 。

---

## 1. 

| | CreatorX（，） | Cuddler（，） |
| --- | --- | --- |
|  | ****。client id/secret、access/refresh token  | Secret Manager（client secret）+ `SocialAccount` （token） |
| OAuth | ： URL、 code、 token |  →  →  |
|  | connector： →  API →  | （draft→approved→publishing→published）、 CAS、 |
|  | pipeline：brief→plan→copy→visual→adapt→（LLM ） | （Scene/Drama/Webtoon）、`share/create` 、nano banana、 |
|  | `fetchMetrics` （ `available:false`，） | `SocialPostMetric` 、、BQ  |
| EDM | 、、、、、（`send` ） | `EmailCampaign` + Resend +  token +  |
|  | 、、、Discord slowmode | 、、 |
|  | `matrix.validateAccountProfile`（ bot/）+ `planStagger` | 、、 |

****：（`pnpm add github:oratis/CreatorX#path:packages/social-ops`  npm  `@CreatorX/social-ops`），。** HTTP**—— HTTP  token ，「」。

---

## 2. 

|  |  |  |  |
| --- | --- | --- | --- |
| **A  + ** | ✅  | `connectors`（12 ）+ `pipeline` + `adapt` + `oauth` | — |
| **B  IP  + agent  bot //DM ** | ✗ **** | ：`matrix/policy` —— （ /  /  /  / ），、、；`planStagger`  | 12 「」， IP /  /  / ； FTC 16 CFR Part 465（2024）《》。`validateAccountProfile`  `kind: bot` / `proxyPool` / `generatedIdentity` |
| **C  + EDM** |  | `edm/*`：CAN-SPAM / GDPR / Gmail-Yahoo 2024 、（/）、、、、 | ****：`compliance.js`  gmail/outlook/qq/163  30 ； ToS  SPF/DKIM/DMARC |
| **D ** | ✅ ， | `community/*`：（≥7:1）、subreddit （`about/rules`）、（）、、Discord  slowmode | ** DM **（`community.UNSUPPORTED`）： spam  prompt injection ； DM  `community` agent ， |

---

## 3. （，）

> **2026-11-17 **：X / Instagram / YouTube / TikTok / Reddit （Cuddler #8108 ）； 2026-09 。， `UNVERIFIED`。

|  |  |  |  |  |  | （） |  |  |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| X | api_direct | OAuth2 PKCE | 280， |  ≤4 /  0.5 –20 、≤8 GB（Premium  125  / 16 GB）； v2  initialize → append → finalize → STATUS | ****： $0.001/ | 50（； 15  100 ）；****： $0.015、 $0.20 |  | ✅（ v2 ，） |
| Instagram | api_direct | Meta Graph v26.0（Facebook Login， Business + FB Page） | 2200，≤30  |  / Reels（3 –15 、≤300 MB），****；`aiGenerated` → `is_ai_generated` | ✅ Insights | 50（； 100 / 50 ， `fetchPublishingLimit()`  `content_publishing_limit`） |  | ✅ |
| Discord | api_direct | Bot token  Webhook | 2000（embed 4096） |  ≤10 | Bot  | 200 |  | ✅ |
| Reddit | **manual_package** | （`submit()` /  OAuth2，） |  300 /  40000 |  /  /  |  | 3（） |  | ✅（API ） |
| YouTube | api_direct | Google OAuth |  100 /  5000 |  only；`aiGenerated` → `status.containsSyntheticMedia` | ✅ | 6（）；：，** Google ** 100 、 1 ，（`limits.projectUploadsPerDay`）， 10000  |  | ✅ |
| TikTok | api_direct（ api_draft） | OAuth2 PKCE；access 2 ，refresh 180 、**** | 2200 |  / ；`aiGenerated` → `post_info.is_aigc` |  `video.list` | 15（）； 6  | ****（： SELF_ONLY、、24  5 ） | ✅ |
|  | manual_package | — |  20 /  1000 / ≤10  |  ≤18（3:4）/  |  | 3 | — | — |
|  | manual_package | — | 1000 |  +  1080×1260 |  | 3 | — | — |
|  | **api_draft** | AppID/AppSecret + IP  |  64 /  120 /  8 |  2.35:1， | （datacube） |  1 / |  freepublish | ✅ |
| B  | api_direct |  OAuth + HMAC-SHA256  |  80 /  2000 / ≤10  |  +  | scope  | 3 | **** | ❌  |
|  | api_direct |  OAuth（`client_key`） | 1000 |  /  | `video.data` scope | 5 | ****（） | ❌  |
|  | api_direct |  OAuth（`app_id`） | 1000 |  | `user_video_info` scope | 5 | **** | ❌  |

`endpointsVerified: false` （B  /  / ）：，****。， `capabilities.js`  `true` 。

---

## 4. 

```
packages/social-ops/
├─ index.js            createSocialOps(deps) · manifest() · 
├─ capabilities.js     12 （PLATFORMS / resolvePlatformId / platformsByMode）
├─ refusals.js         REFUSALS：、、
├─ result.js           ok/fail · httpFailure（429/5xx ，401/403 auth， 4xx ）· resolveDeps（fetch ）
├─ oauth.js            buildAuthorizeUrl / exchangeCode / refreshAccessToken（8  OAuth ，）
├─ adapt.js            adaptForPlatform：、、、、 HTML
├─ connectors/         ：validate(payload) · publish(creds, payload, deps) · fetchMetrics(creds, id, deps)
├─ pipeline/           runContentPipeline(input, {llm, imageGen, gate}) · createLexiconGate
├─ edm/                compliance · audience · suppression · batch(warmup/breaker) · campaign(runEdmCampaign)
├─ community/          playbook(ledger/rules/disclosure) · promoteOnReddit · contributeOnReddit · postToDiscordChannel
└─ matrix/policy.js    validateAccountProfile · dailyCapFor · planStagger
```

**connector **（`connectors/index.js`  `assertConnectorContract` ）：

```js
validate(payload)                            // string[]，、
publish(credentials, payload, deps)          // { success, externalId, url, status, retryable, kind, ... }
fetchMetrics(credentials, externalId, deps)  // { available, metrics?: {impressions, views, likes, comments, shares, saves, raw}, reason? }
```

`status` ：`published` · `draft`（，）· `scheduled`（）· `pending_review`（）· `packaged`（manual_package）。`requiresHumanFinalStep: true` 「，」。

**deps **：`{ fetch, logger, now, sleep, userAgent }`。 `proxy-fetch`（ HTTPS_PROXY）， fetch，Cuddler  fetch。

---

## 5. 

- `server/publish/oauth.js`：`publishTwitter / publishInstagram / publishYouTube / publishTikTok / publishReddit`  stub（`legacyResult()`  `externalId`  `platform_post_id`）。Reddit  2026-11  connector  `publish()` ，`publishReddit`  `submit()`（ `/api/submit`），。`publishDirect` 、`platform_connections`  OAuth ****——，。
- `Dockerfile`  `COPY packages/ packages/`（ `COPY server/` ）——， `MODULE_NOT_FOUND`。
- `publisher` agent、`scheduled-publish`、`/api/publish/direct/:platform` 。

---

## 6. 

```js
const so = require('../packages/social-ops');
const ops = so.createSocialOps({ fetch: require('../server/proxy-fetch') });

//  → （LLM ， companion ）
const out = await ops.pipeline.runContentPipeline({
  brief: { topic: 'EP03 ', cta: 'Watch now', link: 'https://cuddler.ai/s/abc?utm_content=p1', brandVoice: 'warm' },
  platforms: ['x', 'youtube', 'xiaohongshu'],
  locales: ['en', 'zh'],
  assets: { videoUrl: 'https://cdn/ep03.mp4' },
  lexicon: { banned: ['companion', ''] },
}, { llm: { complete: myLlm }, imageGen: myNanoBanana });
out.variants.filter(v => !v.gate.ok);   // ，，

// （）
await ops.publish('x', { accessToken }, { text: out.variants[0].text, threadParts: out.variants[0].threadParts });

// ： +  package id，
const pkg = await ops.publish('xiaohongshu', null, { title, text, mediaUrls });

// EDM： →  →  +  →  send
const { eligible } = ops.edm.filterAudience(list, { suppression });
const check = ops.edm.checkCampaignCompliance({ from, subject, html, unsubscribeUrl, physicalAddress, listUnsubscribe, oneClickUnsubscribe: true, auth });
if (check.ok) await ops.edm.runEdmCampaign({ recipients: eligible, render, send: resendSend, dailyCap: ops.edm.warmupCap(day), breaker });
```

---

## 7. 

`server/__tests__/social-ops-*.test.js`（`npm test` ）：

|  |  |
| --- | --- |
| `social-ops-capabilities` | 12 、manual/draft 、、、connector 、manifest 、** `process.env` ** |
| `social-ops-adapt` | X 、 20  18 、 64/120  HTML 、YouTube  only、IG 30 、B 、Discord 2000 |
| `social-ops-connectors` | 12  connector 、（ fetch）、429/403 、X  v2 （initialize / append / finalize / STATUS）、IG Reels  v26 URL、IG `content_publishing_limit` 、YouTube  private 、IG / YouTube / TikTok  AI 、TikTok SELF_ONLY  refresh 、Reddit  `submit()` RATELIMIT 、 40164 、B 、OAuth URL  |
| `social-ops-pipeline` | plan→write→adapt 、 +  + 、imageGen 、 |
| `social-ops-edm` | 、、、 11 、/、//// |
| `social-ops-community-matrix` | 7:1  + 、、、 submit、 disclosure 、 bot/、 |

---

## 8. （）

> ** 2026-09-08**：。Cuddler 
> `pnpm add "github:oratis/CreatorX#path:/packages/social-ops"` ，
>  **codeload tarball +  commit**（ git  URL），
>  git 。 PR：`LuddiAI/Cuddler#3482`。

1. ~~**Cuddler **~~ ✅ ： `SocialAccount` / `SocialPost` /
   `SocialPostMetric` 、AES-256-GCM 、5  admin ，
    stub 。
2. **，**： CJS +  `require`，
    Next.js `output: "standalone"` ****——
   `node_modules/.pnpm/@CreatorX+social-ops@*/…`（）
   `node_modules/@CreatorX/social-ops`（ pnpm link）。
   **、**， vitest / tsc / build ，
   「 503」。，。
3. **B  /  / **： connector  `endpointsVerified: false`。
   Cuddler **** App（ + ，），
   ——， `true`。
4. ** OAuth **：`server/publish/oauth.js` 
   `buildAuthorizeUrl` / `exchangeCodeForToken` （ env）。
    `packages/social-ops/oauth.js`  env 。
5. **community agent  playbook**：`agents-v2/community.js`  fetch/classify/draft ，
    `promoteOnReddit`  action  Conductor。
6. ** npm**：****。git tarball ，
    npm （72  unpublish）。。
