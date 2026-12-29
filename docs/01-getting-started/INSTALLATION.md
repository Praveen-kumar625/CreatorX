# Installation

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.


```bash
git clone https://github.com/Praveen-kumar625/CreatorX.git
cd CreatorX
npm ci
cd client && npm ci && npm run build && cd ..
npm start
```
Optional demo data: `npm run seed` (`server/seed-demo.js`). Docker: copy `.env.example` to `.env`, set a unique `POSTGRES_PASSWORD` (required, no committed default), then `docker compose up --build` (`docker-compose.yml`) and open http://localhost:8080/CreatorX.
