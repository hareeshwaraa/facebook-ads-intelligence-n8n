// Node: "Code in JavaScript2"
// Sorts ads by total score descending, marks the top-ranked winner,
// and flattens fields into Google Sheets rows.

const ads = $input.all().map(i => i.json);

// Highest score first; ads with broken JSON go to the bottom
ads.sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));

const rows = [];
for (let i = 0; i < ads.length; i++) {
  const ad = ads[i];
  const a = ad.analysis || {};
  const sc = a.scores || {};

  rows.push({
    json: {
      rank: i + 1,
      winner: i === 0,
      adId: ad.adId,
      adLibraryLink: ad.adLibraryLink,
      pageName: ad.pageName,
      startDate: ad.startDate,
      language: a.language || null,
      videoHook: a.video_hook || null,
      captionHook: a.caption_hook || null,
      body: a.body || null,
      videoCta: a.video_cta || null,
      buttonCta: ad.cta,
      audience: a.audience || null,
      painPoint: a.pain_point || null,
      offer: a.offer || null,
      scoreHook: sc.hook,
      scoreClarity: sc.clarity,
      scoreOffer: sc.offer,
      scoreVideo: sc.video,
      scoreCta: sc.cta,
      scoreTrust: sc.trust,
      totalScore: ad.totalScore,
      weakness: a.weakness || null,
      suggestion: a.suggestion || null,
      evidence: ['hook', 'clarity', 'offer', 'video', 'cta', 'trust']
        .map(k => k + ': ' + (a['evidence_' + k] || '-'))
        .join(' | ')
    }
  });
}

return rows;
