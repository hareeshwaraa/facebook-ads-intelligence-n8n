# MySivi Facebook Ads Analysis — Benchmark Results & Engineering Notes

**Author:** Hareeshwaraa P  
**Sample:** 10 active MySivi Facebook ads (India) scraped from Meta Ad Library via Apify  
**Model:** `models/gemini-3.5-flash-lite` (multimodal MP4 video + ad copy)

---

## 1. Weighted Scoring Formula (Out of 100)

Gemini rates each ad from `1` to `10` across six dimensions (with `5` defined as an average Indian app ad, `8+` reserved for clear standouts, and `null` required when evidence is not visible/audible):

| Dimension | Weight |
| :--- | :---: |
| **Hook** | `20` |
| **Clarity** | `20` |
| **Video Execution** | `20` |
| **Offer** | `15` |
| **CTA** | `15` |
| **Trust** | `10` |
| **Total** | **`100`** |

---

## 2. Ranked Results (10-Ad Sample)

| Rank | Ad ID | Page | Hook `/20` | Clarity `/20` | Offer `/15` | Video `/20` | CTA `/15` | Trust `/10` | Total `/100` | Ad Library |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **1** | `1659667758852667` | Kannada page | 16 | 18 | 12 | 16 | 12 | 7 | **81** | [View Ad](https://www.facebook.com/ads/library/?id=1659667758852667) |
| **2** | `1614336490416564` | Spoken English | 16 | 16 | 13.5 | 16 | 9 | 7 | **77.5** | [View Ad](https://www.facebook.com/ads/library/?id=1614336490416564) |
| **3** | `1795144058359504` | Spoken English | 16 | 14 | 12 | 16 | 10.5 | 7 | **75.5** | [View Ad](https://www.facebook.com/ads/library/?id=1795144058359504) |
| **4** | `2193980344877573` | Spoken English | 16 | 14 | 13.5 | 14 | 10.5 | 7 | **75** | [View Ad](https://www.facebook.com/ads/library/?id=2193980344877573) |
| **5** | `1120333074104842` | Spoken English | 14 | 16 | 13.5 | 14 | 10.5 | 6 | **74** | [View Ad](https://www.facebook.com/ads/library/?id=1120333074104842) |
| **6** | `1110017608296698` | Spoken English | 14 | 16 | 13.5 | 14 | 9 | 6 | **72.5** | [View Ad](https://www.facebook.com/ads/library/?id=1110017608296698) |
| **7** | `4712975925515136` | Spoken English | 14 | 16 | 12 | 12 | 10.5 | 7 | **71.5** | [View Ad](https://www.facebook.com/ads/library/?id=4712975925515136) |
| **8** | `2274863216692701` | Spoken English | 14 | 14 | 12 | 12 | 9 | 5 | **66** | [View Ad](https://www.facebook.com/ads/library/?id=2274863216692701) |
| **9** | `2097250707590534` | Spoken English | 16 | 14 | 10.5 | 12 | 7.5 | 5 | **65** | [View Ad](https://www.facebook.com/ads/library/?id=2097250707590534) |
| **10** | `1824165492169932` | Kannada page | 10 | 14 | 12 | 12 | 10.5 | 6 | **64.5** | [View Ad](https://www.facebook.com/ads/library/?id=1824165492169932) |

---

## 3. Key Analytical Takeaways

- **Why video analysis mattered:** 8 of the 10 ads shared identical headline and caption copy (*"MySivi Se Shuru Karo - Sirf ₹1 Mein"* / *"Speak English fluently with the power of AI!"*), making text-only clustering ineffective. Analyzing the MP4 video surfaced distinct hooks, visual styles, and pacing differences.
- **Top creative (`1659667758852667`, 81/100):** Won by a narrow `3.5`-point margin over rank 2 (`77.5/100`). Combined a curiosity-driven phone-call hook (*"If I don't receive calls, are you talking to someone else?"*) with transparent pricing (*"trial at ₹1, then ₹299 per month"*).
- **Recurring creative pattern & weakness:** 6 of the 10 ads used variations of the same "whispering on a call / suspected boyfriend" skit, with abrupt transitions between the skit and the app screen.

---

## 4. Engineering Issues & Fixes Implemented

1. **Apify API endpoint vs. console URL:** Switched from the Apify web console URL (returning HTML) to the Apify v2 dataset JSON API (`/v2/datasets/.../items?format=json`).
2. **Direct binary video handoff:** Avoided Apify key-value store upload permission errors by passing downloaded MP4 binary files directly from n8n to Gemini (`inputType: "binary"`).
3. **Preserving binary attachments in Code nodes:** Updated the first Code node to return `binary: item.binary` alongside cleaned JSON metadata.
4. **Output truncation (`MAX_TOKENS`):** Raised `maxOutputTokens` to `8192`, tightened prompt length constraints, and logged `finishReason`.
5. **Malformed / repeated JSON keys:** Added regex cleanup (` ```json ` fences), malformed `evidence` object stripping fallback, split evidence keys (`evidence_hook`, etc.), and a guard cleaning repeated `video_cta` evidence strings.
6. **Free-tier quota & demand spikes:** Enabled `retryOnFail` (`maxTries: 5`, `waitBetweenTries: 5000`), used Gemini 3.5 Flash Lite, and kept the `Limit` node configurable (`2` for testing, `10` for full runs).
7. **Credential hygiene:** Stored Apify, Gemini, and Google Sheets secrets inside n8n credentials so no API tokens appear in the exported workflow JSON.

---

## 5. Known Limitations

- Scores reflect AI-assessed creative quality from a single run rather than live ad performance (Meta Ad Library does not expose spend, CTR, or installs).
- Cross-run / cross-model variance was observed during testing (e.g., `1824165492169932` moved from `46.5` in an early 2-ad run to `64.5` in the final run), so small point differences should be treated cautiously.
- Spoken CTAs in regional languages/Hindi can occasionally be missed by the model, and claims inside videos (e.g., *"10M+ downloads"*) cannot be externally verified from Ad Library metadata alone.
