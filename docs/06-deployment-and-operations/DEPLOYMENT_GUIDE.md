# Deployment Guide

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

Production: Render Docker web service (Singapore, free tier, ~50s cold start) + Supabase Postgres (Mumbai). Set env names from Configuration doc in host dashboard; `MAILBOX_ENCRYPTION_KEY` required; bootstrap `ADMIN_*`; `DATABASE_URL` pooled with SSL. Verify setup-status + login after deploy; redeploy must preserve data.
