// Node: "Code in JavaScript"
// Normalizes Apify Meta Ad Library metadata, builds the Ad Library URL,
// and keeps the downloaded MP4 binary attached to each ad item.

const out = [];

for (const item of $input.all()) {
  const ad = item.json;
  const snap = ad.snapshot || {};
  const card = (snap.cards && snap.cards[0]) || {};

  const adId = ad.adArchiveID || ad.adArchiveId || ad.adId || null;

  out.push({
    json: {
      adId: adId,
      adLibraryLink: adId ? 'https://www.facebook.com/ads/library/?id=' + adId : null,
      pageName: snap.pageName || ad.pageName,
      headline: card.title || snap.title || null,
      body: card.body || (snap.body && snap.body.text) || null,
      cta: card.ctaText || snap.ctaText || null,
      startDate: ad.startDateFormatted || ad.startDate || null,
      videoUrl: card.videoHdUrl || card.videoSdUrl || null,
      cardCount: (snap.cards || []).length
    },
    binary: item.binary   // keeps the video file
  });
}

return out;
