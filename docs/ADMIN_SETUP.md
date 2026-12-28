<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX  / 

> ****：、、。
> ****： [USER_MANUAL.md §6.2](./USER_MANUAL.md)。

---

## 1. 

### 1.1 （CreatorXes.com）

|  |  |
| --- | --- |
| **** | `wangharp@gmail.com` |
| **** | `users.role = admin`（） +  workspace `admin`（） |
| **** | ， /  |
| **** | <https://CreatorXes.com/#/login（>  Google SSO） |
| **** | ， Invite Codes  |

> ****：， §3 「」 ——  Cloud SQL 。**** git 、、Slack 。

### 1.2  / 

 bootstrap， §2。

---

## 2.  / 

### 2.1  ENV （ —  admin ）

 `.env` ：

```bash
ADMIN_EMAIL=admin@CreatorX.local
ADMIN_PASSWORD=Admin12345
ADMIN_NAME=Local Admin
```

：

```bash
preview_start CreatorX
# ：node server/index.js
```

：

```
Default admin account created: admin@CreatorX.local
```

（）：

```
Promoted admin@CreatorX.local to admin role
```

（`users.role = admin`）， **Invite Codes** nav 。

> ** admin **：
>
> - Email: `admin@CreatorX.local`
> - Password: `Admin12345`
>
> ****。 admin  + 。

### 2.2  demo seed 

```bash
node server/seed-demo.js
```

：

- Email: `demo@CreatorX.dev`
- Password: `demo1234`
- : `users.role = admin`
-  seed 12  KOL + 2  campaign

 / ，。

### 2.3  SQL （ / ）

（SQLite ：`data.db`；Postgres ：cloud-sql-proxy → port 5434）：

```sql
-- 1.  user（ bcrypt hash ，）
--  Node.js ：
--   require('bcryptjs').hashSync('YourPassword', 10)
INSERT INTO users (id, email, password_hash, name, role)
VALUES (
  '<uuid>',
  'admin@yourdomain.com',
  '$2a$10$<bcrypt hash>',
  'Your Name',
  'admin'
);

-- 2.  user  workspace（）
INSERT INTO workspaces (id, name, slug, owner_user_id, plan)
VALUES ('<ws-uuid>', 'Your Workspace', 'your-ws-<short-uuid>', '<user-uuid>', 'starter');

INSERT INTO workspace_members (workspace_id, user_id, role)
VALUES ('<ws-uuid>', '<user-uuid>', 'admin');
```

---

## 3. （）

****： `cloud-sql-proxy` +  Cloud SQL 。

```bash
# 1.  proxy
cloud-sql-proxy --port 5434 gameclaw-492005:us-central1:CreatorX-db &

# 2.  hash
node -e "console.log(require('bcryptjs').hashSync('NewStrongPassword123', 10))"
# （ $2a$10$...）

# 3.  prod
node -e "
const { Client } = require('pg');
const c = new Client({
  host: 'localhost',
  port: 5434,
  user: 'postgres',
  password: '<.env DATABASE_URL >',
  database: 'CreatorX',
});
c.connect()
  .then(() => c.query(\"UPDATE users SET password_hash = \$1 WHERE email = \$2 RETURNING id, email\", ['$2a$10$< hash>', 'wangharp@gmail.com']))
  .then(r => { console.log('updated:', r.rows); return c.end(); });
"

# 4.  proxy
kill %1
```

****：

- ****  prod  commit
- （ / Slack DM）
-  /  hash

---

## 4. （）

### 4.1 

（Invite Codes）****：

| （per-email） | （invite code） |
| --- | --- |
|  →  token +  →  | （`INFLX-XXXXXXXX`） →  |
| 、 | 、（1-1000） |
|  Workspace Settings → Members  |  Invite Codes （） |

### 4.2 

** `users.role = 'admin'` **。 workspace- admin ：

- workspace admin（ admin of one ws）→ ****  invite code
- platform admin（`users.role = 'admin'`）→  invite code， workspace

### 4.3 

1.  platform admin 
2.  **Invite Codes**
3. ：
   - **Target workspace**（）： workspace
   - **Default role**（）：（admin / editor / viewer）
   - **Max uses**（）：1-1000
   - **Expires (days)**（）：1-365；
   - **Note**（）：， "Q2 partner batch"
4.  **Generate code** →  `INFLX-PS7TYXR4` 
5.  **Copy code**  **Copy link** 

### 4.4 

|  |  |  |
| --- | --- | --- |
| **Active**（） |  | used_count < max_uses  |
| **Exhausted**（） |  | used_count >= max_uses |
| **Expired**（） |  expires_at | NOW > expires_at |
| **Revoked**（） |  |  Revoke  |

 active （lookup ）。

### 4.5 

1.  <https://CreatorXes.com/#/signup（> `/#/signup?code=INFLX-XXXXXXXX`）
2.  →  **Continue**
3.  → 「 XX  XX ， N 」
4.  +  +  →  **Create account**
5. ， `/pipeline`

### 4.6 API 

|  |  |  |  |
| --- | --- | --- | --- |
| `POST` | `/api/invite-codes` | platform admin |  |
| `GET` | `/api/invite-codes` | platform admin |  |
| `DELETE` | `/api/invite-codes/:id` | platform admin |  |
| `GET` | `/api/invite-codes/lookup/:code` | （） | （ workspace  + ，） |
| `POST` | `/api/auth/register-with-code` | （） |  |

### 4.7 

```sql
-- 
CREATE TABLE invite_codes (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,          -- "INFLX-XXXXXXXX"
  workspace_id TEXT NOT NULL,         --  workspace
  role TEXT NOT NULL DEFAULT 'editor',
  max_uses INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMP,               -- nullable = 
  revoked_at TIMESTAMP,               -- nullable = 
  note TEXT,
  created_by TEXT NOT NULL,           --  user.id
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 
CREATE TABLE invite_code_redemptions (
  id TEXT PRIMARY KEY,
  invite_code_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  email TEXT NOT NULL,
  redeemed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

：

- `2026-04-27-invite-codes` — 
- `2026-04-27-invite-code-redemptions` — 

### 4.8 

- **** ——  =  workspace
-  ** / **，
-  `max_uses` + `expires_at`，
-  = （），
- `users.role = 'admin'`  invite-codes API （ RBAC permissions ）——  workspace admin 

### 4.9  prod 

```bash
cloud-sql-proxy --port 5434 gameclaw-492005:us-central1:CreatorX-db &

node -e "
const { Client } = require('pg');
const c = new Client({ host: 'localhost', port: 5434, user: 'postgres', password: '<env>', database: 'CreatorX' });
c.connect().then(async () => {
  const r = await c.query(\`
    SELECT ic.code, ic.used_count, ic.max_uses, ic.expires_at, ic.revoked_at, ic.note,
           w.name AS workspace, u.email AS created_by
    FROM invite_codes ic
    LEFT JOIN workspaces w ON ic.workspace_id = w.id
    LEFT JOIN users u ON ic.created_by = u.id
    ORDER BY ic.created_at DESC
  \`);
  console.table(r.rows);
  await c.end();
});
"

kill %1
```

---

## 5.  Smoke Test

 5 ：

```text
1.  platform admin 
2.  Invite Codes  —  + 
3.  → （max_uses=2, expires=7d）
4.  →  /#/signup?code=INFLX-XXXXXXXX
5.  →  /pipeline
6.  Invite Codes — used_count  1
7.  →  Revoked
8.  →  "Invite code revoked"
```

 = 。

---

## 6. 

|  |  |
| --- | --- |
| `/api/auth/register` |  410 Gone， `/signup`  |
| `/api/invitations/:token/accept`（per-email ） | ， |
| Workspace Settings → Invite Member | ，UI  |
|  |  |
| RBAC permissions |  API  `users.role` ， RBAC  |

---

## 7. 

- ** GUI ** —— ，max_uses / expires_at （ revoke ）
- ** / ** ——  note ，
- ** IP ** —— `/api/auth/register-with-code`  authLimiter； Cloud Run / Cloudflare 
- **** ——  `invite_code_redemptions`  DB

 Sprint 。

---

**Last updated**: 2026-04-27（feature  commit ）
