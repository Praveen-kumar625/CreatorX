# Project Overview

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.


**Verified:** CreatorX (`package.json`) is a Node/Express + React/Vite creator-campaign workspace by Praveen Kumar Jayswal. Hash-routed UI (`client/src/App.jsx`) covers Conductor, Content Studio, Calendar, Connections, Analytics, Community Inbox, Ads, Translate, Agents, Pipeline, Campaigns, ROI, Contacts, KOL Database, Marketplace, Discovery, Reviews, Users; admins also see Invite Codes and Apify Runs.

Data is SQLite by default or PostgreSQL via `DATABASE_URL` (`server/database.js`, `.env.example`). AI runs on the user's own provider key (BYOK, 10 providers per README/`client/src/components/ByokCard.jsx`) or server fallback keys. Money displays in ₹ (`client/src/utils/currency.js`).

**Status:** live on Render with Supabase Postgres (verified in production checks, 29 Dec 2026). Most third-party integrations are optional and report NEEDS SETUP until configured. Marketplace contains sample data. See [limitations](09-maintenance/KNOWN_LIMITATIONS.md).
