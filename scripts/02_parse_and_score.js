// Node: "Code in JavaScript1"
// 1) Reads Gemini's JSON output (repairing common malformed evidence blocks),
// 2) Computes weighted score out of 100, and 3) Re-attaches ad metadata.

const weights = { hook: 20, clarity: 20, offer: 15, video: 20, cta: 15, trust: 10 };

function readJson(text) {
  try {
    return JSON.parse(text);
  } catch (e) {}

  const withoutEvidence = text.replace(/"evidence"\s*:\s*\{[\s\S]*?\}\s*,\s*(?="weakness")/, '');
  try {
    return JSON.parse(withoutEvidence);
  } catch (e) {}

  return null;
}

const geminiItems = $input.all();
const adItems = $('Limit').all();   // the ads, in the same order as gemini's answers

const results = [];

for (let i = 0; i < geminiItems.length; i++) {
  const ad = adItems[i].json;
  const g = geminiItems[i].json;

  // Join all parts of the answer into one text
  let text = g.content.parts.map(p => p.text || '').join('');

  // Remove ```json marks if Gemini added them
  text = text.replace(/```json/g, '').replace(/```/g, '').trim();

  const analysis = readJson(text);

  // Fix: Gemini sometimes repeats video_cta and puts an evidence sentence in it
  if (analysis && typeof analysis.video_cta === 'string' && /from video/i.test(analysis.video_cta)) {
    analysis.video_cta = null;
  }

  // Score each part out of 10, then convert to its configured weight
  let total = null;
  if (analysis && analysis.scores) {
    total = 0;
    for (const key in weights) {
      const s = Number(analysis.scores[key]) || 0;
      total = total + (s / 10) * weights[key];
    }
    total = Math.round(total * 10) / 10;
  }

  results.push({
    json: {
      adId: ad.adId,
      adLibraryLink: ad.adLibraryLink,
      pageName: ad.pageName,
      startDate: ad.startDate,
      headline: ad.headline,
      caption: ad.body,
      cta: ad.cta,
      analysis: analysis,
      totalScore: total,
      finishReason: g.finishReason,
      parseError: analysis === null
    }
  });
}

return results;
