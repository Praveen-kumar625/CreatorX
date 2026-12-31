# CreatorX hackathon enhancements

- Open Agentic Web: `GET /agent-manifest.json`, `GET /.network.json`, `POST /api/open-agentic/run` with `predict` / `allocate` tools over the trained Influencer Intel model. Bounded inputs, no workspace data or secrets.
- Nebius Token Factory: BYOK provider in Connections (key in browser only, per-request header, never stored/logged). Live use requires the operator's own Nebius key.
- Twilio Voice: `POST /api/twilio/voice` signed TwiML webhook; set `TWILIO_AUTH_TOKEN` and exact `TWILIO_WEBHOOK_URL`, point your own Twilio number at it. CreatorX does not provision numbers. `GET /api/twilio/status` reports configured boolean only.
