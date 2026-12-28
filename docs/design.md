<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX Design System

> ** UI 。**  CreatorX 。

---

## 0. Token （Single Source of Truth）

**Token （hex /  / cubic-bezier），。**

|  |  |  |
|---|---|---|
| Web | `client/src/index.css` | `:root` CSS （ `--bg-primary`、`--accent`、`--radius`） |

**：**  token  `client/src/index.css`  `:root` ；" token、、"。 hex  `.jsx`  `.css` ， bug， `var(--xxx)`。

---

## 1. 

### 1.1 

|  |  |
|---|---|
| **AI First** | ，。UI  AI 、、 |
| **Dark by Default** | ，，（、ROI）"" |
| **Information Dense** | 。， +  + ， |
| **Trust Through Transparency** |  AI （plan、、Ads ）、、。 |
| **Progress Visibility** | （Discovery、Conductor plan、）， spinner |

### 1.2 

- ****（B2B SaaS， Linear / HubSpot ）
- **AI **（" AI "）
- ****（， APAC + ）
- ****（）

### 1.3 

❌ ****（ `#EEE` / `#CCC` / `light-gray`）—— +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
❌ ** emoji **（ decoration / user ， /  SVG）
❌ **** ——  + ，
❌ ** light mode**（ v2.0 ）
❌ ****（ dialog  toast； drawer / inline panel）
❌ ** form  placeholder  label**（WCAG 2.1 Level A ）

---

## 2. 

### 2.1 

 5  token， 4-6%：

```
Layer 0: var(--bg-primary)        — 
Layer 1: var(--bg-secondary)      —  / 
Layer 2: var(--bg-card)           —  / drawer / modal
Layer 3: var(--bg-card-hover)     — hover / 
Layer 4: var(--bg-input)          — input / textarea / select
```

**：**
- （Layer 0  Layer 4 ）
-  `rgba(0,0,0,0.6)`  + Layer 2 

### 2.2  (Accent)

 token：`var(--accent)`（ `#6c5ce7`） + `var(--accent-hover)` + `var(--accent-light)` (15% )

|  |  |
|---|---|
| **CTA （）** | `class="btn btn-primary"`（ accent，）—  1  |
| **Active tab / nav** | `border-color: var(--accent)`、 accent |
| ** / hover ** | accent  |
| **** | `var(--accent-light)`  + accent  |

### 2.3 

|  | Token |  |
|---|---|---|
| Success | `--success` (#00d2a0 cyan-green) + `--success-bg` |  toast、KOL  |
| Warning | `--warning` (#fdcb6e amber) + `--warning-bg` | 、429  |
| Danger | `--danger` (#ff6b6b coral) + `--danger-bg` | 、bounced contact、 |
| Info | `--info` (#74b9ff sky) + `--info-bg` |  toast、tooltip |

**：**
- ，
-  (`--danger`) """"， / 

---

## 3. 

### 3.1 

 token，：

|  | px |  |
|---|---|---|
|  H2  | 24-28 |  |
|  H3 | 16-18 |  |
|  label | 13 | `client/src/index.css` `.form-label` |
|  | 14 |  |
|  / muted | 12 |  |
|  / uppercase | 12 + `letter-spacing: 0.5px` | `.table th` |

### 3.2 

| Token |  |
|---|---|
| `var(--text-primary)` | 、、 |
| `var(--text-secondary)` | 、 |
| `var(--text-muted)` | （、ID、） |

---

## 4. 

 spacing token； 4px / 8px / 12px / 16px / 24px / 32px ，：

-  padding: 16px () / 24px ()
- : 8px / 12px / 16px / 24px
- /: 24px / 32px
- : 16-24px

---

## 5. 

| Token |  |  |
|---|---|---|
| `var(--radius-sm)` | 8px | 、tag、input |
| `var(--radius)` | 12px | 、modal |
| `var(--radius-lg)` | 16px | （hero、empty state） |

---

## 6. 

| Token |  |
|---|---|
| `var(--shadow)` | 、drawer |
| `var(--shadow-lg)` | modal、toast  |

 inset shadow /  shadow  —— Dark theme 。

---

## 7. 

### 7.1 

```jsx
<button className="btn btn-primary">Save</button>     {/* ，accent  */}
<button className="btn btn-secondary">Cancel</button> {/* ，bg-card  */}
<button className="btn-icon" aria-label={t('common.close')} title={t('common.close')}>✕</button>
```

**：**
-  1  `btn-primary`
- icon **** `aria-label`  `title`（）—— ， icon 

### 7.2 

```jsx
<div className="card">  {/* bg-card + border + radius */}
  <h3>Card title</h3>
  <p>Content</p>
</div>
```

### 7.3 

```jsx
<div className="form-group">
  <label className="form-label" htmlFor="name">Name</label>
  <input id="name" className="form-input" />
</div>
```

**：**
-  input  `<label>` （`htmlFor` + `id` ）——  placeholder  label，Sprint 2 task C5 ，
- `placeholder` ，
-  input ， `var(--danger)`  + 12px

### 7.4 

```jsx
<span className="badge badge-green">approved</span>
<span className="badge badge-orange">pending</span>
<span className="badge badge-red">failed</span>
<span className="badge badge-purple">3 steps</span>
<span className="badge badge-gray">draft</span>
```

### 7.5 

API  spinner：

```jsx
{loadError && data.length === 0 && (
  <ErrorCard error={loadError} onRetry={loadData} />
)}
```

`ErrorCard`  `error`（Error / string）+ `onRetry`（）+  `title` / `body` / `compact`。

### 7.6 

App  `<ErrorBoundary>`， UI 。 lazy-loaded  `<Suspense>`  `<ErrorBoundary>`，。

---

## 8. 

### 8.1 （）

```
┌─────────────────────────────────────────────────────┐
│ Sidebar (240px)  │  Main wrapper                    │
│ - Logo           │  ┌─ GlobalHeader ──────────────┐ │
│ - Workspace      │  │ Campaign select | Lang switch│ │
│ - Nav (17 links) │  └──────────────────────────────┘ │
│ - User menu      │  Main content                    │
└─────────────────────────────────────────────────────┘
```

`client/src/App.jsx`  `<aside class="sidebar">` ；nav  `aria-label` + `title`（，）。

### 8.2 （）

。`/login`  AuthPage，`/accept-invite?token=xxx`  AcceptInvitePage，`/`  LandingPage。

### 8.3 

- 
- ESC （Browser ， `e.stopPropagation()`）
-  ✕ （ `aria-label={t('common.close')}`）
-  480-680px， drawer  modal

### 8.4 Drawer

「」（ ContactThreadDrawer ）。， 400-560px。

---

## 9. （i18n）

### 9.1 

`client/src/i18n.jsx` 、（`en` + `zh`）。 key  `nav.conductor` / `auth.sign_in` / `roi.title`。

### 9.2 

- ** `t('key')`**，/
-  key ****（ key ）
-  `{{var}}` ：`t('campaigns.kols_total', { count: 4 })`
-  snake_case（ i18n key ）

### 9.3 

`<LanguageSwitcher />`  GlobalHeader。 `localStorage`，。

---

## 10.  (a11y)

### 10.1 

1. ** icon  `aria-label` + `title`**（ + tooltip）
2. ** form input  label**（`<label htmlFor>`  `aria-label`）
3. ** `aria-label`**（ nav ）
4. ****（ +  + ✕ ，）
5. ****： Tab  + Enter/Space 

### 10.2 ErrorBoundary 

 ErrorBoundary ， fallback UI 「」+「」。`role="alert"` 。

### 10.3 

- Modal （ AcceptInvitePage  name input）
- Modal （，Sprint 2 C5 ）

---

## 11. 

 token； CSS：

- `transition: all 0.15s` —  hover、tab 
- `animation: fadeIn 0.2s ease` — toast / modal 
- `animation: spin 1s linear infinite` — loading spinner

**：**
-  / bounce  —— 
- （>500ms） progress feedback， button disabled

---

## 12. 

`recharts` （ bundle）。

|  |  |
|---|---|
|  | RoiDashboard  BarChart  |
|  | LineChart（//） |
|  | PieChart  BarChart |

**：**
```js
const FUNNEL_COLORS = ['#6c5ce7', '#74b9ff', '#54a0ff', '#a29bfe', '#00d2a0', '#fdcb6e', '#ff9ff3', '#00b894'];
```

**：**
-  3D / 
- （"%"、"K"、"M"）
- 0  "-"  0，

---

## 13.  / 

1. ❌  AppContent  ErrorBoundary （ React tree ）
2. ❌  button  `<a href>` （； link）
3. ❌  form  loading / disabled （）
4. ❌  unrelated  Toast（Toast ）
5. ❌  `console.log` （ `logger.debug` from `server/logger.js`）
6. ❌  React state  serializable （ Date ）—— 

---

## 14. 

 [`ROADMAP_2026-Q2.md`](./ROADMAP_2026-Q2.md)：
- Sprint 1 task C5 — `<FormField>`  + （WCAG 2.1 Level A）
- Sprint 2 task C2 — Vitest 
-  —  Storybook （）
