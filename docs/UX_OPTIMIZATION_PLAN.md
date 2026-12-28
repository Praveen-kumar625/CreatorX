<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX UX （ + ）

> ****： [TESTING_GUIDE.md](TESTING_GUIDE.md) + [USER_MANUAL.md](USER_MANUAL.md) + 。
> ****：**P0 **；P1 ；P2  sprint。
> ** commit**：（ `4619956` + invite-codes feature）

---

## 0. （）

### 🔴 P0 —  / ，

| # |  |  |  |
| --- | --- | --- | --- |
| **P0a** | ** workspace**， `Workspace context required`， |  |  workspace（ user.name ） |
| **P0b** | ， toast "Workspace context required" |  |  401/onboarding  toast， onboarding  |
| **P0c** |  ——  |  | AuthPage / SignupWithCodePage / AcceptInvitePage  👁  |
| **P0d** | （`App.jsx` Loading / `ConfirmDialog` Close / `LanguageSwitcher` title / `ConnectionsPage` SMTP labels） | ， |  i18n |
| **P0e** |  `/pipeline`， KOL →  |  |  campaign  `/conductor`（） |
| **P0f** | ，****， |  | " + "， 1  |
| **P0g** | InviteCodesPage  workspace ， "—"， |  |  + " workspace" |
| **P0h** | AuthPage "Have an invite code? Sign up here →" ——  Sign In  |  | ， Sign In  |

### 🟡 P1 — ：

| # |  |  |
| --- | --- | --- |
| **P1a** |  lookup  fallback `body.error` | （CODE_NOT_FOUND ）， `body.error`  |  i18n key  |
| **P1b** |  link ，URL  hash  `?code=` ； `/#/signup?code=`  |  tooltip  |
| **P1c** | " onboarding"（ workspace） |  —  |
| **P1d** | InviteCodes ，， |  |

### 🟢 P2 —  backlog，

| # |  |  |
| --- | --- | --- |
| P2a | 17  |  |
| P2b | Forgot password  |  + token  |
| P2c |  240px  |  |
| P2d |  onboarding  tour |  Conductor ， |
| P2e |  |  |
| P2f |  auto-save  |  |
| P2g |  undo | （ soft-delete） |
| P2h |  | ，PR  |
| P2i | （ max_uses / expires_at） | ， |

---

## 1. P0 （）

### P0a + P0b: Onboarding 

****：`server/index.js`  `initializeDefaultData()` + `client/src/api/client.js`  `request()` 
****：

1. Server ： user  workspace ****（ "{name}'s workspace"）
2. Client ： `Workspace context required` ** toast**， onboarding banner 

### P0c: Password 

****：3  auth  + 1  password （ AcceptInvitePage / SignupWithCodePage / AuthPage）
****： input  👁 / 🙈  toggle `type="password"` ↔ `type="text"`，

### P0d: 4  i18n

****：4 

- `client/src/App.jsx:40` — `<p>Loading...</p>` → `t('common.loading')`
- `client/src/components/ConfirmDialog.jsx:45` — `aria-label="Close"` → `t('common.close')`
- `client/src/components/LanguageSwitcher.jsx:13` — `title="Language"` → `t('language.title')`
- `client/src/pages/ConnectionsPage.jsx:489-502` — SMTP Host/User/Password label  `t('connections.smtp_host'...)`

 i18n keys（EN + ZH）。

### P0e: First-time landing redirect

****：`client/src/App.jsx` Routes
****：`/` ：

-  campaigns →  `/pipeline`
-  campaigns → `/conductor`（， AI  plan）

### P0f:  share 

****：`InviteCodesPage.jsx`
****： panel  +  +  link + （）

### P0g:  workspace 

****：`InviteCodesPage.jsx`
****：workspace ，" workspace"（ `/workspace/settings`  sidebar workspace switcher）

### P0h: AuthPage 

****：`AuthPage.jsx`
****：

- "Have an invite code" link  `btn btn-secondary auth-submit`（）
-  Sign In ****

---

## 2. P1 

| Item |  |  |
| --- | --- | --- |
| P1a | i18n  cover， | — |
| P1b | InviteCodesPage `Copy link`  tooltip |  link  |
| P1d | InviteCodesPage  | reset note （）， |

---

## 3. i18n 

 P0d ， audit：

1. EN/ZH  sections  ✅（）
2.  section  key  ✅（）
3.  → i18n 
4.  key 

---

## 4. （）

 `admin@CreatorX.local / Admin12345` ：

```text
□ （ workspace）→ "Welcome, your workspace was set up automatically"
□  EN/ZH → ，
□ "Sign up with invite code"（）
□  👁 
□ ，（ + ）
□  viewer  → /invite-codes 
□  "Workspace context required" toast 
□  unhandled error
```

---

## 5.  vs 

|  |  |  |
| --- | --- | --- |
| P0a + P0b（onboarding） | ✅ Done | `ensureUserHasWorkspace` helper +  login/me ；client  toast |
| P0c（password toggle） | ✅ Done |  `<PasswordInput>` ，3  auth  |
| P0d（i18n hardcoded） | ✅ Done | `App.jsx` Loading / `ConfirmDialog` Close / `LanguageSwitcher` title / `ConnectionsPage` SMTP labels  i18n |
| P0e（redirect） | ✅ Done | `<HomeRedirect>` ， campaign  |
| P0f（share panel） | ✅ Done |  panel，3 （） |
| P0g（empty state） | ✅ Done |  workspace  + CTA  |
| P0h（AuthPage button） | ✅ Done |  `btn btn-secondary auth-submit`  |
|  | ✅ Done | 255 server tests pass + vite build clean +  EN/ZH |

---

## 6.  Sprint （P2）

 [`docs/ROADMAP_2026-Q2.md`](./ROADMAP_2026-Q2.md) Sprint 3：

- Forgot password
- 
- 
- （）
- 
-  + undo
- onboarding tour 

---

**Last reviewed**: 2026-04-27
**Next review**:  + Sprint 3 
