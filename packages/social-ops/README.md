<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# @CreatorX/social-ops

Credential-free social operations capability layer.

No `process.env` reads, no database, no credential storage. Hosts inject `{ fetch, llm, imageGen }` and pass credentials per call.

## Usage

```js
const so = require('@CreatorX/social-ops');
const ops = so.createSocialOps({ fetch });
```

## Contents

- `capabilities` — 12-platform capability matrix (`x`, `instagram`, `discord`, `reddit`, `youtube`, `tiktok`, `xiaohongshu`, `wechat_channels`, `wechat_mp`, `bilibili`, `douyin`, `kuaishou`)
- `refusals` — explicit product boundaries and compliant alternatives
- `oauth` — `buildAuthorizeUrl`, `exchangeCode`, `refreshAccessToken`
- `adapt` — deterministic per-platform text/media adaptation
- `connectors` — uniform `validate` / `publish` / `fetchMetrics` connectors
- `pipeline` — `runContentPipeline` + `createLexiconGate`
- `edm` — compliance, audience filtering, suppression, warm-up/complaint breaker, campaign runner
- `community` — contribution ledger, rule assessment, disclosure, Reddit/Discord helpers
- `matrix` — owned-account policy validation and staggered scheduling

Tests: `server/__tests__/social-ops-*.test.js` (`npm test`).
