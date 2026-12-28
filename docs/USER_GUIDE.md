<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# CreatorX 

> 。"/， +  KOL + "。

---

## 

1. [](#1-)
2. [：10 ](#2-10-)
3. [：](#3-)
4. [（Content Studio +  Agent）](#4-content-studio---agent)
5. [（Connections + Calendar）](#5-connections--calendar)
6. [KOL （Campaigns · Pipeline · KOL Database · Contacts）](#6-kol-campaigns--pipeline--kol-database--contacts)
7. [（Community Inbox）](#7-community-inbox)
8. [（Ads）](#8-ads)
9. [（Translate）](#9-translate)
10. [（Analytics + ROI）](#10-analytics--roi)
11. [Conductor：](#11-conductor)
12. [、](#12-)
13. [（Billing）](#13-billing)
14. [Agent （）](#14-agent-)
15. [、](#15-)

---

## 1. 

CreatorX 「AI  + KOL  + 」，：

- **" AI" Agent**（、、、、、SEO、、、、……）。 Agent /。
- ****。 Campaign、KOL、、。//。
- ** OAuth ** + **Intent URL **。 OAuth （Twitter/X, LinkedIn, YouTube, TikTok, Instagram, Facebook, Threads, Pinterest, Reddit, Medium, Ghost, WordPress） API ；。
- **Conductor **。， Agent  DAG ，。

 **Pipeline **（`/pipeline`），。

---

## 2. ：10 

> ： →  Twitter  → 。

1. ****
   - ， **Sign up**，/ **Google **。
   - 。

2. **（，）**
   -  → **Connections**。
   -  Twitter/X  **Connect**， OAuth 。， Intent URL（），""。

3. ** Content Studio **
   -  → **Content Studio**。
   -  ****：Twitter。
   -  **Brief** ，："：？"
   -  **Quality tier**：`fast`（Haiku， 10¢） `quality`（Sonnet， 25¢）。
   -  **Generate**。 5–10  hook、、hashtags、CTA 。

4. ****
   - ， **Schedule**。
   -  ****（ "Direct"， "Intent"）。
   -  ****。， 60 ， Publisher Agent 。
   -  **Calendar** ，（pending/running/complete/error）。

「 →  → 」。。

---

## 3. ：

（）：

|  |  |  |
|---|---|---|
| Conductor | `/conductor` | ， Agent  |
| Content Studio | `/studio` | （///） |
| Calendar | `/calendar` |  |
| Connections | `/connections` | /API Key |
| Billing | `/billing` | 、、Stripe  |
| Analytics | `/analytics` |  |
| Community | `/inbox` |  @/ 、、 |
| Ads | `/ads` | （Meta/Google/TikTok） |
| Translate | `/translate` |  16  |
| Agents | `/agents` |  Agent  |
| Pipeline | `/pipeline` | // ； Discovery |
| Campaigns | `/campaigns` | KOL  |
| ROI | `/roi` |  ROI  |
| Contacts | `/contacts` | KOL （//） |
| Data | `/data` |  |
| KOL Database | `/kol-database` |  KOL （ Campaign ） |
| Users | `/users` | （） |

**** ：
- **Campaign **：""， Contacts、KOL Database、Pipeline 。
- **Language Switcher**：。
- **Workspace Switcher**（）：。
- ****（）：，。

---

## 4. （Content Studio +  Agent）

### 4.1 Content Studio 

 `/studio`，：

**（）**：
- **Format**：twitter / linkedin / blog / email / caption / youtube-short / image。
- **Brief**：。（、、/）。
- **Preset **：（""""）。
- **Quality tier**（）：`fast`  Haiku/Gemini Flash， 10¢；`quality`  Sonnet， 25¢。
- **Save as preset**： brief 。

**（）**：
- ， Agent 。
-  **Hook**、**Body**、**Hashtags**、**CTA**、**Word Count**、**Reasoning**。
-  + 。

### 4.2 

|  | Agent |  |  |
|---|---|---|---|
| twitter / linkedin / blog / email / caption / youtube-short | `content-text` |  | 10¢（fast）/ 25¢（quality） |
| image | `content-visual` | 、、 | 10–20¢（ Claude  prompt +  API） |
| video | `content-video`（ Agents ） |  +  | ~40¢（ +  ElevenLabs ） |
| voice | `content-voice`（ Agents ） |  | 3–15¢ |

### 4.3  Preset 

Preset ""。 preset：
- ****（：""、""）
- ****（："#WellnessMonday，"）
- ****（："618 /  / "）

 preset  Analytics ，。

---

## 5. （Connections + Calendar）

### 5.1 Connections：

：`/connections`。

** API （OAuth）**：
- Twitter / X、LinkedIn、Instagram（Business ）、YouTube、TikTok、Facebook、Threads、Pinterest、Reddit

**API Key **（ API Key  Token）：
- Medium、Ghost、WordPress

** Intent URL（，）**：
- Bluesky、Weibo 

****：
1.  **Connect**。
2. OAuth ，。
3. API Key ， Token/Key + 。
4.  "Connected" 。
5.  **Disconnect** （ token，）。

### 5.2 Calendar：

：`/calendar`。

-  `scheduled_publishes` 。
- ****：=pending、=running、=complete、=error、=cancelled。
- ，、、（intent/direct）、（）。
- ：（429、5xx、）， 2  → 10  → 30  → 2 ， 3 （ `max_attempts`）。（、subreddit ） error 。

### 5.3  vs 

 Content Studio ：
- **Schedule**： +  →  Publisher Agent。
- **Publish now**：。 OAuth ，； Intent URL 。

---

## 6. KOL （Campaigns · Pipeline · KOL Database · Contacts）

： →  KOL →  → 。

### 6.1 Campaigns：——

：`/campaigns`。

 **+ New Campaign**，：
- **Name**："618  ·  KOL"。
- **Platforms**：TikTok / YouTube / Instagram / Twitch / X（）。
- **Daily KOL target**： KOL。
- **Budget**：。
- **Filter criteria**：、、。

 KOL 、、。

> **Campaign **：， Campaign 。，Contacts、Pipeline、KOL Database  scope 。

### 6.2 Pipeline：

：`/pipeline`， Tab：

**Pipeline Tab**：
- ： KOL 、、、。。

**Discovery Tab**：
-  YouTube （："vegan skincare review"）。
- （：10k–200k）。
-  **Run Discovery**。 YouTube API（ 101 ），， KOL 。

### 6.3 KOL Database： KOL 

：`/kol-database`。

-  Campaign  KOL 。
- 、、、。
- （scraping / done / error）、AI 、。
- **Import from Campaign**： KOL ，。
- **Export CSV**：。

### 6.4 Contacts：

：`/contacts`。

 KOL ：
Scrape → Write → Review → Send → Monitor → Done

 KOL ：
- **Contract**：（pending / signed）。
- **Content**：（submitted / approved / published）。
- **Payment**：（pending / paid）。

****：
1.  Campaign  KOL →  Contacts 。
2.  **Generate Drafts**， `kol-outreach` Agent，（v1 ， $0）。
3. /。
4. （ Connections ）。

>  ****——，。

---

## 7. （Community Inbox）

：`/inbox`。

****：
-  **Fetch new**， `community` Agent  fetch action， X（Twitter）@ `inbox_messages`。
- LinkedIn / Instagram / TikTok  v1 。

**（triage）**：
-  **Classify**，Agent  sentiment（positive/neutral/negative） priority（high/normal/low）。

****：
-  **Draft reply**，Agent 。
- ，****，。

****： Tabs  open / replied / archived / 。

---

## 8. （Ads）

：`/ads`。

****，。， Meta Ads Manager / Google Ads / TikTok Ads Manager 。

****：
-  & 
- （）
- （）
- （awareness / traffic / conversion / leads / retention ）
- （Meta / Google / TikTok ）

****：
- （campaign > ad set > ad）
- （ + ）
- （、、、）
- 
- UTM 

**（）**： Meta/Google/TikTok Ads API  Roadmap。

---

## 9. （Translate）

：`/translate`。

。。

**（）**：
- **Title**（，）
- **Source content**：。
- **Source language**：。
- **Format**：tweet / post / blog / email / caption / ad（）。
- **Tone words**：（ "playful, casual"）。
- **Preserve terms**：（、、SKU）。
- **Target languages**： 16 （es / fr / de / pt-BR / ja / ko / zh-CN / zh-TW / ar / hi / id / it / nl / pl / tr / ru）， BCP-47 （ `vi`、`th`、`sv-SE`）。

**（）**：
- ，、（）、 hashtags、（""）。
-  **Copy** 。

****： 40–60¢ ，。

---

## 10. （Analytics + ROI）

### 10.1 Analytics 

：`/analytics`。

：

- **Spend **：、。
- **Agent **：、Token 。
- **Agent **： Agent  runs、、、、p95 。
- **Platform **： / 。
- **Preset **：，。
- **Content type **：。

### 10.2 ROI Dashboard

：`/roi`。

（） ROI ：、、（ Ads + Analytics ）。

### 10.3  Analytics Agent 

 **Agents** （`/agents`） `analytics` Agent：
- ：metrics  + window（7d / 30d ）+ 
- ：
  - **Headline**：
  - **Insights**：（：platform / content / cost / pipeline / audience），
  - **Anomalies**：/
  - **Recommendations**：（ Agent）
  - **Data gaps**：

 25¢。

---

## 11. Conductor：

：`/conductor`。

****： Agent ，"， → 3 （Twitter、LinkedIn、Blog） →  →  → "。

****：
1. （）。
2.  **Plan**。 Claude  DAG ，：
   -  Agent
   - （）
   - 
   - 
3. ， OK， **Approve & Run**。
4. （）。。
5. ，（content_pieces、scheduled_publishes ），。

** Conductor**：，，。

---

## 12. 、

### 12.1 

- **/**：15  5 （）。
- **Google **：。
- ** 7 **，。

### 12.2 （Workspace）

- ： Campaign、KOL、、。
-  **Workspace Switcher** 。
- 。

### 12.3 

：`/workspace/settings`。

- 。
- **Invite member**： + ，。
- ****：
  - **Admin**：（、、）
  - **Editor**：/、 Agent、
  - **Viewer**：
- 。

### 12.4 （ Admin）

：`/users`。

- 。
- （）。
- 。

---

## 13. （Billing）

：`/billing`。

### 

|  |  | Agent  |  |  |
|---|---|---|---|---|
| Free | $0 | 100 runs/， 3  Agent | 1 |  |
| Starter | $29 | 2,000 runs/， Agent | 3 | / |
| Pro | $99 | 10,000 runs/， Claude Sonnet  | 10 |  |
| Business | $299 |  runs，， SerpAPI  | ∞ | / |

### /

-  **Upgrade**， Stripe Checkout 。
- **Manage billing**： Stripe Customer Portal 、、。
- 。

### ？

-  Agent ，。
- 。

---

## 14. Agent （）

 Agent  `/agents` （）。 Conductor 。

### 
| Agent ID |  |  |  |  |
|---|---|---|---|---|
| `strategy` |  |  +  | ICP、、、 | ~22¢ |
| `research` |  |  | 、+、、3–5  | ~28¢ |
| `competitor-monitor` |  | /URL  | 、、、、 |  |
| `seo` | SEO Brief |  URL |  + 、、、 | ~20¢ |
| `review-miner` |  |  | 、、、、 | ~15¢ |

### 
| Agent ID |  |  |  |
|---|---|---|---|
| `content-text` | （tw/li/blog/email/caption/yt-short） | Hook + Body + Hashtags + CTA + Reasoning | 10¢（fast）/ 25¢（quality） |
| `content-visual` |  |  URL +  prompt | 10–20¢ |
| `content-video` |  | Hook（≤5s）+ 4–8  + CTA， | ~40¢ |
| `content-voice` |  | MP3（Data URL） | 3–15¢ |

### 
| Agent ID |  |  |  |
|---|---|---|---|
| `publisher` |  | intent / direct | intent  1  URL；direct  OAuth  | $0 |
| `translate` |  | — | ， | 40–60¢ |

### KOL 
| Agent ID |  |  |  |  |
|---|---|---|---|---|
| `discovery` | YouTube  |  +  |  | 101 YouTube / |
| `kol-outreach` |  |  +  |  contacts  | $0（v1 ） |

### 
| Agent ID |  | action |  |
|---|---|---|---|
| `community` |  | fetch / classify / draft |  @、、。。 | ~5¢/ |
| `analytics` |  | — |  headline + insights + anomalies + recommendations + data gaps | ~25¢ |

---

## 15. 、

### 
-  Agent  `costEstimate`， USD 。
- Conductor  DAG 。
-  `agent_runs` ，Analytics 。

### YouTube API 
- ：10,000 /。
-  Discovery ：101 （search.list 100 + channels.list 1）。
-  `youtube_quota` 。

### 
-  Calendar  error_message。
- ****（429、5xx、timeout）： 2→10→30→120 。
- ****（、subreddit ）： error ，。
-  `max_attempts` ， 3 。

### OAuth 
- （ TikTok） access_token 。 401 。
-  Connections ， Disconnect → Connect  OAuth 。

### 
- （Translate 、Conductor ）。
-  `fast` ，/ `quality`。
-  3K ，2K 。

### 
- KOL Database  CSV 。
- Analytics  Agent API （ Plugin API ）。

---

## ：

|  |  |
|---|---|
| **Agent** |  AI ，/ |
| **Conductor** |  Agent DAG  |
| **Workspace** | ， |
| **Campaign** | KOL ， KOL  |
| **Scheduled Publish** | ， 60s  |
| **Intent URL** | ， OAuth |
| **Direct Mode** |  OAuth API  |
| **Preset** |  Brief  |
| **Tier（fast/quality）** | ， |

---

*：2026-04-23*
* Bug， GitHub Issues 。*
