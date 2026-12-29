Author: Praveen Kumar Jayswal

Audit date: 29 December 2026. Base: `76b83c9` on branch `operation-omega-audit`. Local isolated tests only; no production operation, push, secret, or paid service was used.

# Repository Architecture

CreatorX is a React/Vite HashRouter client plus Express API. Data uses SQLite by default or PostgreSQL through DATABASE_URL. Sessions use HttpOnly cookies with CSRF protection. Workspaces scope campaigns, contacts, pipeline, content, analytics and integrations. BYOK AI keys stay browser-held and travel per request. Optional BullMQ/Redis, email, publishing, discovery and analytics integrations degrade honestly when unconfigured.

Main surfaces: Discovery, KOL Database, Campaigns, Pipeline, Marketplace, Conductor, Agents, Content Studio, Calendar, Community Inbox, Connections, Ads, Translate, Analytics, ROI, Reviews, Users, Invite Codes and Apify Runs. `server/index.js` remains large (about 7,395 lines at baseline), a maintainability risk.
