import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const payload = JSON.parse(await readFile('.reference/press/payload.json', 'utf8')).data.data[0];
const newsState = JSON.parse(await readFile('.reference/press/news-state.json', 'utf8'));
const doc = payload.document;

await mkdir('public/press/news', { recursive: true });
await mkdir('public/press/series', { recursive: true });

function extFromContentType(ct, url) {
  if (ct?.includes('png')) return 'png';
  if (ct?.includes('webp')) return 'webp';
  if (ct?.includes('jpeg') || ct?.includes('jpg')) return 'jpg';
  if (/\.png(\?|$)/i.test(url)) return 'png';
  return 'jpg';
}

function normalizeUrl(url) {
  // Prefer clean jpeg/png without webp negotiation surprises so standard extensions always match
  return url.replace('auto=format,compress', 'auto=compress').replace('auto=compress,format', 'auto=compress');
}

async function downloadFile(url, basePath) {
  const cleanUrl = normalizeUrl(url);
  for (const ext of ['jpg', 'png', 'webp']) {
    const existing = `${basePath}.${ext}`;
    try {
      const s = await stat(existing);
      if (s.size > 0) return { file: existing, bytes: s.size, cached: true };
    } catch {}
  }

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(cleanUrl, { headers: { Accept: 'image/jpeg,image/png,*/*' } });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${cleanUrl}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const ext = extFromContentType(res.headers.get('content-type'), cleanUrl);
      const outPath = `${basePath}.${ext}`;
      await writeFile(outPath, buf);
      return { file: outPath, bytes: buf.length, cached: false };
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise(r => setTimeout(r, 400 * attempt));
    }
  }
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const i = cursor++;
      results[i] = await worker(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, next));
  return results;
}

// Merge featured_news_1 and featured_news_2 if not already in newsState (check by id)
const allNewsMap = new Map();
for (const item of newsState) {
  allNewsMap.set(item.id, item);
}
for (const feat of [doc.featured_news_1, doc.featured_news_2]) {
  if (feat && !allNewsMap.has(feat.id)) {
    allNewsMap.set(feat.id, feat);
  }
}

// Preserve original newsState ordering
const allNews = [...newsState];
for (const feat of [doc.featured_news_1, doc.featured_news_2]) {
  if (feat && !allNews.some(n => n.id === feat.id)) {
    allNews.push(feat);
  }
}

console.log(`Downloading images for ${allNews.length} news articles + series...`);
let totalBytes = 0;

const processedNews = await runPool(allNews, 8, async item => {
  const id = item.id;
  const imgData = item.data.image;
  const revData = item.data.image_reveal;
  const mainUrl = imgData.retina?.url || imgData.url;
  const revealUrl = revData.retina?.url || revData.url;
  const [mainRes, revealRes] = await Promise.all([
    downloadFile(mainUrl, `public/press/news/${id}-main`),
    downloadFile(revealUrl, `public/press/news/${id}-reveal`),
  ]);
  totalBytes += mainRes.bytes + revealRes.bytes;
  return {
    id,
    date: item.data.date,
    category: {
      uid: item.data.category.uid,
      name: item.data.category.data.name,
    },
    title: item.data.title.map(t => t.text).join(' ').trim(),
    url: item.data.link?.url || '#',
    image: {
      src: '/' + path.relative('public', mainRes.file).replaceAll('\\', '/'),
      width: imgData.retina?.dimensions?.width || imgData.dimensions.width,
      height: imgData.retina?.dimensions?.height || imgData.dimensions.height,
    },
    imageReveal: {
      src: '/' + path.relative('public', revealRes.file).replaceAll('\\', '/'),
      width: revData.retina?.dimensions?.width || revData.dimensions.width,
      height: revData.retina?.dimensions?.height || revData.dimensions.height,
    },
  };
});

const processedSeries = [];
for (let sIdx = 0; sIdx < payload.series.length; sIdx++) {
  const s = payload.series[sIdx];
  const volumes = await runPool(s.data.volumes, 4, async (vol, vIdx) => {
    const tag = `s${sIdx + 1}-vol${String(vIdx + 1).padStart(2, '0')}`;
    const dImg = vol.image;
    const mImg = vol.image_mobile;
    const [dRes, mRes] = await Promise.all([
      downloadFile(dImg.retina?.url || dImg.url, `public/press/series/${tag}-desktop`),
      downloadFile(mImg.retina?.url || mImg.url, `public/press/series/${tag}-mobile`),
    ]);
    totalBytes += dRes.bytes + mRes.bytes;
    return {
      title: vol.title.map(t => t.text).join(' ').trim(),
      url: vol.link?.url || '#',
      image: {
        src: '/' + path.relative('public', dRes.file).replaceAll('\\', '/'),
        width: dImg.retina?.dimensions?.width || dImg.dimensions.width,
        height: dImg.retina?.dimensions?.height || dImg.dimensions.height,
      },
      imageMobile: {
        src: '/' + path.relative('public', mRes.file).replaceAll('\\', '/'),
        width: mImg.retina?.dimensions?.width || mImg.dimensions.width,
        height: mImg.retina?.dimensions?.height || mImg.dimensions.height,
      },
    };
  });
  processedSeries.push({
    id: s.id,
    name: s.data.name.map(t => t.text).join(' ').trim(),
    date: s.data.date,
    volumes,
  });
}

const output = {
  metaTitle: doc.meta_title ? `monopo london | ${doc.meta_title}` : 'monopo london | Press & news',
  metaDescription: doc.meta_description || 'Press, news, events, features, and articles from monopo london.',
  title: doc.title.map(t => t.text).join(' ').trim(),
  categories: doc.categories.map(c => ({
    uid: c.category.uid,
    name: c.category.data.name,
  })),
  featuredIds: [doc.featured_news_1?.id, doc.featured_news_2?.id].filter(Boolean),
  news: processedNews,
  series: processedSeries,
  contact: {
    description: doc.contact_description,
    emailLabel: doc.contact_link_label,
    emailUrl: doc.contact_link_url?.url || 'mailto:press@monopo.london',
    pressKitLabel: doc.contact_press_kit_label,
    pressKitUrl: doc.contact_press_kit?.url || '#',
  },
};

await writeFile('public/press/data.json', JSON.stringify(output, null, 2));
console.log(`Done! Saved public/press/data.json (${processedNews.length} news, ${processedSeries.length} series, ${(totalBytes / 1024 / 1024).toFixed(2)} MB total assets).`);
