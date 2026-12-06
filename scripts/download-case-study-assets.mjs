import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import vm from 'node:vm';
import sharp from 'sharp';

const stateSource = await readFile('.reference/work/state.js', 'utf8');
const ctx = { window: {} };
vm.runInNewContext(stateSource, ctx);
const state = ctx.window.__NUXT__.state;

const outDir = 'public/work/projects';
await mkdir(outDir, { recursive: true });
await mkdir('public/images', { recursive: true });

// 1. Save cursor arrow SVG extracted from c-Cursor-info-circle-arrow
const cursorArrowSvg = `<svg width="16.6" height="51.7" viewBox="0 0 33.2 103.4" xmlns="http://www.w3.org/2000/svg"><path fill="#000000" d="M16.9 103.4l16.3-16.7-.7-.7-15.4 15.7V0h-1v101.7L.7 86l-.7.7 16.3 16.7.3-.3z"/></svg>`;
await writeFile('public/images/cursor-arrow.svg', cursorArrowSvg);

// 2. Download 4226-bump.jpeg for PixiRelatedProjects displacement
const bumpUrl = 'https://monopo.london/4226-bump.jpeg';
const bumpRes = await fetch(bumpUrl);
if (!bumpRes.ok) throw new Error(`Failed bump: ${bumpRes.status}`);
const bumpBuf = Buffer.from(await bumpRes.arrayBuffer());
const bumpMeta = await sharp(bumpBuf).metadata();
await writeFile('public/images/4226-bump.jpg', bumpBuf);

const assetManifest = [
  { local: '/images/cursor-arrow.svg', source: 'inline c-Cursor-info-circle-arrow SVG', width: 16.6, height: 51.7, bytes: Buffer.byteLength(cursorArrowSvg) },
  { local: '/images/4226-bump.jpg', source: bumpUrl, width: bumpMeta.width, height: bumpMeta.height, bytes: bumpBuf.length },
];

async function fetchWithRetry(url, tries = 4) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      lastErr = new Error(`HTTP ${res.status} for ${url}`);
    } catch (err) {
      lastErr = err;
    }
    await new Promise(r => setTimeout(r, 400 * (i + 1)));
  }
  throw lastErr;
}

// Deduplicated image download map: url -> { src, width, height, blurDataURL }
const imageJobs = new Map();
function queueImage(field) {
  if (!field || !field.url) return;
  if (!imageJobs.has(field.url)) {
    imageJobs.set(field.url, { url: field.url, thumbUrl: field.thumb?.url || null, fallbackDim: field.dimensions, result: null });
  }
}

const localVideoSlugs = new Set([
  'yonex-ezone-espresso-brown',
  'onitsuka-tiger-finish-line-cafe',
  'nkora-coffee',
  'barbour-wallace-gromit-christmas',
  'ghost-messaging-app-brand-identity',
  'canada-goose-the-art-of-film-berlin-2021',
]);
const videoJobs = new Map();
const audioJobs = new Map();

for (const p of state.projects) {
  const d = p.data;
  if (d.cover?.url) queueImage(d.cover);
  if (d.audio?.url) audioJobs.set(d.audio.url, { url: d.audio.url, slug: p.uid, result: null });
  for (const b of (d.body || [])) {
    if (b.slice_type === 'full-width_image' || b.slice_type === 'in-margin_image') {
      for (const it of (b.items || [])) {
        if (it.image?.url) queueImage(it.image);
        if (it.reveal_image?.url) queueImage(it.reveal_image);
        if (it.video?.url && localVideoSlugs.has(p.uid)) videoJobs.set(it.video.url, { url: it.video.url, slug: p.uid, result: null });
      }
    } else if (b.slice_type === 'two_columns') {
      for (const it of (b.items || [])) {
        if (it.image_left?.url) queueImage(it.image_left);
        if (it.image_right?.url) queueImage(it.image_right);
        if (it.video_left?.url && localVideoSlugs.has(p.uid)) videoJobs.set(it.video_left.url, { url: it.video_left.url, slug: p.uid, result: null });
        if (it.video_right?.url && localVideoSlugs.has(p.uid)) videoJobs.set(it.video_right.url, { url: it.video_right.url, slug: p.uid, result: null });
      }
    } else if (b.slice_type === 'video') {
      if (b.primary?.poster?.url) queueImage(b.primary.poster);
    } else if (b.slice_type === 'gallery') {
      for (const it of (b.items || [])) if (it.image?.url) queueImage(it.image);
    }
  }
}

console.log(`Queued ${imageJobs.size} unique images, ${videoJobs.size} local MP4s, ${audioJobs.size} MP3s`);

// Download images with concurrency 16
const imgEntries = [...imageJobs.values()];
let imgIdx = 0;
await Promise.all(Array.from({ length: 16 }, async () => {
  while (imgIdx < imgEntries.length) {
    const job = imgEntries[imgIdx++];
    const hash = crypto.createHash('sha1').update(job.url).digest('hex').slice(0, 12);
    const buffer = await fetchWithRetry(job.url);
    const meta = await sharp(buffer).metadata();
    const ext = meta.format === 'jpeg' ? 'jpg' : (meta.format || 'jpg');
    const local = `/work/projects/img-${hash}.${ext}`;
    const diskPath = `public${local}`;
    if (!existsSync(diskPath)) await writeFile(diskPath, buffer);
    const blurBuf = await sharp(buffer).resize(8, 8, { fit: 'cover' }).jpeg({ quality: 55 }).toBuffer();
    const blurDataURL = `data:image/jpeg;base64,${blurBuf.toString('base64')}`;
    job.result = { src: local, width: meta.width || job.fallbackDim?.width || 1200, height: meta.height || job.fallbackDim?.height || 800, blurDataURL };
    assetManifest.push({ local, source: job.url, width: job.result.width, height: job.result.height, bytes: buffer.length });
  }
}));

// Download flagship MP4 videos with concurrency 6
const vidEntries = [...videoJobs.values()];
let vidIdx = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (vidIdx < vidEntries.length) {
    const job = vidEntries[vidIdx++];
    const hash = crypto.createHash('sha1').update(job.url).digest('hex').slice(0, 12);
    const local = `/work/projects/vid-${hash}.mp4`;
    const diskPath = `public${local}`;
    let bytes = 0;
    if (!existsSync(diskPath)) {
      const buffer = await fetchWithRetry(job.url);
      await writeFile(diskPath, buffer);
      bytes = buffer.length;
    } else {
      bytes = (await stat(diskPath)).size;
    }
    job.result = local;
    assetManifest.push({ local, source: job.url, width: null, height: null, bytes });
  }
}));

// Download MP3 audio files
for (const job of audioJobs.values()) {
  const hash = crypto.createHash('sha1').update(job.url).digest('hex').slice(0, 12);
  const local = `/work/projects/aud-${hash}.mp3`;
  const diskPath = `public${local}`;
  const buffer = await fetchWithRetry(job.url);
  await writeFile(diskPath, buffer);
  job.result = local;
  assetManifest.push({ local, source: job.url, width: null, height: null, bytes: buffer.length });
}

function parseGradient(xml = '') {
  const attr = name => {
    const m = xml.match(new RegExp(`\\b${name}="([^"]*)"`, 'i'));
    return m ? m[1] : null;
  };
  const pair = (val, defX, defY) => {
    if (!val) return [defX, defY];
    const parts = val.split(',').map(Number);
    return [Number.isFinite(parts[0]) ? parts[0] : defX, Number.isFinite(parts[1]) ? parts[1] : defY];
  };
  return {
    color1: attr('color1') || '#16254b',
    color2: attr('color2') || '#23418a',
    color3: attr('color3') || '#aadfd9',
    color4: attr('color4') || '#e64f0f',
    colorSize: Number(attr('colorsize') ?? 0.75),
    colorSpacing: Number(attr('colorspacing') ?? 0.52),
    colorRotation: Number(attr('colorrotation') ?? -0.381592653589793),
    colorSpread: Number(attr('colorspread') ?? 4.52),
    colorOffset: pair(attr('coloroffset'), -0.7741174697875977, -0.20644775390624992),
    displacement: Number(attr('displacement') ?? 5),
    seed: Number(attr('seed') ?? 0.18),
    transformPosition: pair(attr('position'), -0.2816110610961914, -0.43914794921875),
    zoom: Number(attr('zoom') ?? 0.72),
    spacing: Number(attr('spacing') || 5),
  };
}

const asText = blocks => (blocks || []).map(b => b.text || '').join('').trim();
const mapImage = field => (field?.url ? { ...imageJobs.get(field.url).result, alt: field.alt || '' } : null);
const mapVideo = field => (field?.url ? (videoJobs.get(field.url)?.result || field.url) : null);
const mapRichText = blocks => (blocks || []).map(b => ({
  type: b.type,
  text: b.text || '',
  spans: (b.spans || []).map(s => ({ start: s.start, end: s.end, type: s.type, url: s.data?.url || null, target: s.data?.target || null })),
}));

// Also load existing catalog.json so thumbnail local paths are reused for related projects
const catalog = JSON.parse(await readFile('public/work/catalog.json', 'utf8'));
const thumbByUid = Object.fromEntries(catalog.projects.map(p => [p.uid, p.image]));

const projectsData = state.projects.filter(p => p.data.visibility).map(p => {
  const d = p.data;
  let textIdx = 0;
  const slices = (d.body || []).map(s => {
    if (s.slice_type === 'full-width_image' || s.slice_type === 'in-margin_image') {
      return {
        type: s.slice_type,
        items: (s.items || []).map(it => ({
          image: mapImage(it.image),
          reveal: mapImage(it.reveal_image),
          video: mapVideo(it.video),
          ratio: it.image?.dimensions ? (it.image.dimensions.height / it.image.dimensions.width) * 100 : 56.25,
        })).filter(it => it.image || it.video),
      };
    }
    if (s.slice_type === 'two_columns') {
      return {
        type: 'two_columns',
        items: (s.items || []).map(it => ({
          leftImage: mapImage(it.image_left),
          leftVideo: mapVideo(it.video_left),
          leftRatio: it.image_left?.dimensions ? (it.image_left.dimensions.height / it.image_left.dimensions.width) * 100 : (1824 / 1460) * 100,
          rightImage: mapImage(it.image_right),
          rightVideo: mapVideo(it.video_right),
          rightRatio: it.image_right?.dimensions ? (it.image_right.dimensions.height / it.image_right.dimensions.width) * 100 : (1824 / 1460) * 100,
        })),
      };
    }
    if (s.slice_type === 'text') {
      const subtitle = asText(s.primary?.subtitle);
      const title = asText(s.primary?.title1);
      if (subtitle) textIdx += 1;
      return {
        type: 'text',
        index: subtitle ? (textIdx < 10 ? `0${textIdx}` : String(textIdx)) : null,
        subtitle,
        title,
        paragraphs: mapRichText(s.primary?.paragraph),
      };
    }
    if (s.slice_type === 'video') {
      return {
        type: 'video',
        videoId: s.primary?.video_url?.video_id ? String(s.primary.video_url.video_id) : null,
        poster: mapImage(s.primary?.poster),
      };
    }
    if (s.slice_type === 'gallery') {
      return {
        type: 'gallery',
        items: (s.items || []).map(it => mapImage(it.image)).filter(Boolean),
      };
    }
    return null;
  }).filter(Boolean);

  return {
    uid: p.uid,
    title: asText(d.title),
    metaTitle: d.meta_title || `${asText(d.title)} | monopo london`,
    metaDescription: d.meta_description || '',
    color: d.color || '#FFFFFF',
    gradient: parseGradient(d.gradient || ''),
    liveUrl: d.live?.url || null,
    client: d.client || '',
    roles: (d.roles || []).map(r => r.label).filter(Boolean),
    deliverables: (d.deliverables || []).map(r => r.label).filter(Boolean),
    date: d.date || '',
    recognitions: (d.recognitions || []).map(r => ({ label: r.label || '', url: r.link?.url || null })).filter(r => r.label),
    cover: mapImage(d.cover),
    thumbnail: thumbByUid[p.uid] || null,
    introLeft: d.intro_text?.[0]?.left ? mapRichText(d.intro_text[0].left) : [],
    introRight: d.intro_text?.[0]?.right ? mapRichText(d.intro_text[0].right) : [],
    audio: d.audio?.url ? audioJobs.get(d.audio.url).result : null,
    slices,
    team: (d.team || []).map(m => ({ role: m.job_title || '', name: m.name || '' })).filter(m => m.role || m.name),
    partners: (d.partners || []).map(m => ({ role: m.job_title || '', name: m.name || '' })).filter(m => m.role || m.name),
  };
});

// Also store /work page gradient from .reference/work/data.json
const workRefData = JSON.parse(await readFile('.reference/work/data.json', 'utf8'));
const workGradient = parseGradient(workRefData.payloadGradient || workRefData.stateGradient || '');

await writeFile('public/work/projects.json', JSON.stringify({ workGradient, projects: projectsData }, null, 2));
await writeFile('public/work/project-assets.json', JSON.stringify(assetManifest.sort((a, b) => a.local.localeCompare(b.local)), null, 2));

const totalBytes = assetManifest.reduce((s, a) => s + a.bytes, 0);
console.log(`SUCCESS! Saved ${projectsData.length} projects, ${assetManifest.length} local assets (${(totalBytes / 1048576).toFixed(2)} MB)`);
