<div align="center">

# 📊 Facebook Ads Intelligence Pipeline (n8n + Apify + Gemini)

**Automated Meta Ad Library creative intelligence workflow that scrapes active video ads, runs multimodal Gemini video analysis, computes weighted scores out of 100, and exports ranked insights to Google Sheets.**

[![n8n](https://img.shields.io/badge/n8n-Workflow%20Automation-EA4B71?style=for-the-badge&logo=n8n&logoColor=white)](https://n8n.io/)
[![Gemini](https://img.shields.io/badge/Gemini-3.5%20Flash%20Lite-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Apify](https://img.shields.io/badge/Apify-Meta%20Ad%20Library-97D700?style=for-the-badge)](https://apify.com/)
[![Google Sheets](https://img.shields.io/badge/Google%20Sheets-Ranked%20Export-0F9D58?style=for-the-badge&logo=googlesheets&logoColor=white)](https://sheets.google.com/)

</div>

---

## 📖 Table of Contents

- [✨ Overview](#-overview)
- [🧠 Workflow Architecture](#-workflow-architecture)
- [⚙️ Node-by-Node Pipeline](#️-node-by-node-pipeline)
- [📐 Weighted Scoring Rubric](#-weighted-scoring-rubric)
- [📊 Key Findings (10-Ad Sample)](#-key-findings-10-ad-sample)
- [🛠️ Engineering Highlights](#️-engineering-highlights)
- [📁 Repository Structure](#-repository-structure)
- [💻 Setup & How to Run](#-setup--how-to-run)
- [⚠️ Limitations](#️-limitations)

---

## ✨ Overview

Most ad-copy analyzers only inspect text—yet **8 out of 10 active MySivi ads** in the scraped India Meta Ad Library sample shared the **exact same headline and caption**. Without watching the video creatives, those 8 ads look virtually identical.

This **n8n automation pipeline** solves that by:
1. Pulling active Meta Ad Library records from an **Apify dataset**.
2. Downloading each ad's **HD MP4 video (`cards[0].videoHdUrl`)** and preserving the binary stream alongside ad metadata.
3. Sending both the **video file and ad copy** to **Gemini (`models/gemini-3.5-flash-lite`)** for strict, evidence-backed creative evaluation.
4. Repairing/parsing Gemini's structured JSON, calculating a **weighted score out of 100**, sorting ads by rank, and appending the ranked leaderboard to **Google Sheets**.

---

## 🧠 Workflow Architecture

```mermaid
flowchart LR
    A[Manual Trigger] --> B[HTTP Request<br/>Fetch Apify Dataset JSON]
    B --> C[HTTP Request1<br/>Download MP4 Video Binary]
    C --> D[Code in JavaScript<br/>Normalize Metadata + Attach Binary]
    D --> E[Remove Duplicates<br/>Dedupe by adId]
    E --> F[Limit<br/>2 Demo / 10 Full Run]
    F --> G[Analyze Video<br/>Gemini 3.5 Flash Lite]
    G --> H[Code in JavaScript1<br/>JSON Repair + Weighted Score /100]
    H --> I[Code in JavaScript2<br/>Sort Descending + Flag Winner]
    I --> J[Append Row in Sheet<br/>Google Sheets Export]
```

---

## ⚙️ Node-by-Node Pipeline

| Order | n8n Node | Type | Responsibility |
| :---: | :--- | :--- | :--- |
| `1` | **When clicking ‘Execute workflow’** | Manual Trigger | Starts on-demand workflow execution |
| `2` | **HTTP Request** | HTTP Request v4.5 | Fetches scraped Meta Ad Library JSON items from Apify dataset API (token stored in n8n credential) |
| `3` | **HTTP Request1** | HTTP Request v4.5 | Downloads the MP4 video from `$json.snapshot.cards[0].videoHdUrl` |
| `4` | **Code in JavaScript** | Code v2 | Extracts `adId`, builds `adLibraryLink`, normalizes `pageName`/`headline`/`body`/`cta`/`startDate`, and preserves `binary: item.binary` ([script](scripts/01_clean_and_attach_video.js)) |
| `5` | **Remove Duplicates** | Remove Duplicates v2 | Deduplicates items by `adId` to safeguard re-scrapes |
| `6` | **Limit** | Limit v1 | Caps batch size (`10` for full run; set to `2` for quota-safe testing) |
| `7` | **Analyze video** | Google Gemini v1.2 | Analyzes MP4 + headline + caption + CTA button using `models/gemini-3.5-flash-lite` (`maxOutputTokens: 8192`, `retryOnFail: 5`) |
| `8` | **Code in JavaScript1** | Code v2 | Strips markdown fences, repairs malformed JSON blocks, calculates weighted `/100` score, and logs `finishReason` ([script](scripts/02_parse_and_score.js)) |
| `9` | **Code in JavaScript2** | Code v2 | Sorts ads descending by `totalScore`, sets `rank` and `winner` (`rank === 1`), and flattens evidence strings ([script](scripts/03_sort_and_format_sheet.js)) |
| `10` | **Append row in sheet** | Google Sheets v4.7 | Appends 25 structured columns (`rank`, `winner`, hooks, CTA, scores, weakness, suggestion, evidence) to Google Sheets |

---

## 📐 Weighted Scoring Rubric

Gemini scores each dimension from **1 to 10** (calibrated so `5` represents an average Indian app ad, `8+` is reserved for clear standouts, and `null` is returned when unseen/inaudible):

| Criterion | Weight | What Is Evaluated |
| :--- | :---: | :--- |
| **Hook** | `20` | First 3 seconds of video + caption opening hook |
| **Clarity** | `20` | How quickly and clearly the core value proposition is understood |
| **Video Execution** | `20` | Pacing, visuals, transitions, and on-screen text delivery |
| **Offer** | `15` | Trial/pricing transparency (e.g., `₹1 trial` and renewal terms) |
| **CTA** | `15` | Spoken/on-screen call-to-action alignment with button CTA |
| **Trust** | `10` | Credibility cues, social proof, and authenticity of presentation |

---

## 📊 Key Findings (10-Ad Sample)

- **Top-Ranked Creative:** Ad [`1659667758852667`](https://www.facebook.com/ads/library/?id=1659667758852667) (`MySivi AI - Practice English`, Kannada) scored **81/100** (`Hook 16`, `Clarity 18`, `Offer 12`, `Video 16`, `CTA 12`, `Trust 7`), narrowly ahead of Rank 2 (`1614336490416564`, **77.5/100**).
- **Why It Stood Out:** Used a short, curiosity-driven phone-call hook paired with explicit pricing (*"trial at ₹1, then ₹299 per month"*), whereas most competing ads only mentioned `₹1`.
- **Creative Fatigue Across Sample:** 6 of the 10 ads repeated variations of the same "whispering on a call / suspected boyfriend" skit, frequently suffering from abrupt transitions between the skit and the app screen.

Full 10-ad scoreboard and ad-by-ad notes are documented in [`docs/analysis-findings.md`](docs/analysis-findings.md).

---

## 🛠️ Engineering Highlights

- **Resilient JSON Parsing:** Handles `MAX_TOKENS` edge cases, strips ` ```json ` wrappers, repairs malformed `evidence` objects, and guards against repeated `video_cta` fields.
- **Zero-Key-Leak Export:** Uses n8n credential references for Apify, Gemini, and Google Sheets—no API keys or tokens are stored inside the exported workflow JSON.
- **Binary Preservation:** Explicitly forwards `binary: item.binary` through JavaScript transformation nodes so MP4 files stream directly into Gemini without intermediate Apify KV storage.

---

## 📁 Repository Structure

```text
facebook-ads-intelligence-n8n/
├── workflow/
│   └── mysivi-facebook-ads-intelligence.json   # Importable n8n workflow (no embedded secrets)
├── scripts/
│   ├── 01_clean_and_attach_video.js            # Metadata normalization + binary preservation
│   ├── 02_parse_and_score.js                   # Gemini JSON repair + weighted /100 scoring
│   └── 03_sort_and_format_sheet.js             # Ranking, winner flag & Google Sheets formatting
├── docs/
│   └── analysis-findings.md                    # 10-ad benchmark table, insights & troubleshooting log
├── .gitignore
└── README.md
```

---

## 💻 Setup & How to Run

1. **Import the Workflow**
   - Open **n8n** → **Workflows** → **Import from File** and select [`workflow/mysivi-facebook-ads-intelligence.json`](workflow/mysivi-facebook-ads-intelligence.json).
2. **Configure Credentials in n8n**
   - **Apify (`httpTemplatedCustomAuth`)**: Header Auth with `Authorization: Bearer <YOUR_APIFY_TOKEN>`, and update the dataset URL in **HTTP Request** if using a fresh scrape.
   - **Google Gemini (`googlePalmApi`)**: Add your Gemini API key.
   - **Google Sheets (`googleSheetsOAuth2Api`)**: Connect your Google account and select your target spreadsheet.
3. **Run**
   - Set **Limit** to `2` for a quick quota-friendly test or `10` for a full run, then click **Execute workflow**.
   - *(Note: Meta Ad Library MP4 URLs expire after a few days; if `HTTP Request1` returns `403`, re-run the Apify scraper to refresh dataset video URLs.)*

---

## ⚠️ Limitations

- **Creative Quality vs. Ad Spend Performance:** Scores reflect Gemini's structured evaluation of creative quality, not real ROAS, CTR, or CPI (Meta Ad Library does not expose spend or conversion metrics).
- **Non-Determinism Across Models/Runs:** Score deltas of `1–3` points can vary between runs or Gemini model versions, and spoken regional-language CTAs can occasionally be missed.
