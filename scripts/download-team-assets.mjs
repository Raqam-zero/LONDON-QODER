import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const payload = JSON.parse(await readFile('.reference/team/payload.json', 'utf8'));
const doc = payload.data.data[0].document;
const rawMembers = JSON.parse(await readFile('.reference/team/members.json', 'utf8'));

await mkdir('public/team/members', { recursive: true });

function pngSize(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  throw new Error('Could not parse JPEG dimensions');
}

function webpSize(buf) {
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  if (chunk === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  throw new Error(`Unsupported WebP chunk: ${chunk}`);
}

function getDimensions(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50) return { format: 'png', ...pngSize(buf) };
  if (buf[0] === 0xff && buf[1] === 0xd8) return { format: 'jpeg', ...jpegSize(buf) };
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return { format: 'webp', ...webpSize(buf) };
  throw new Error('Unknown image format');
}

async function fetchImage(url, destBase) {
  const res = await fetch(url, { headers: { Accept: 'image/png,image/jpeg,*/*' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const info = getDimensions(buf);
  const ext = info.format === 'jpeg' ? 'jpg' : info.format;
  const filePath = `${destBase}.${ext}`;
  await writeFile(filePath, buf);
  return { file: filePath, publicPath: `/${filePath.replace(/^public\//, '')}`, bytes: buf.length, ...info, source: url };
}

async function fetchBlurDataUrl(url) {
  if (!url) return '';
  const res = await fetch(url, { headers: { Accept: 'image/jpeg,image/png,*/*' } });
  if (!res.ok) return '';
  const type = res.headers.get('content-type') || 'image/jpeg';
  const buf = Buffer.from(await res.arrayBuffer());
  return `data:${type};base64,${buf.toString('base64')}`;
}

const dimensions = [];

// 1. Static /team/*.png graphics
const staticNames = ['all-1', 'all-2', 'all-3', 'all-4', 'ring-1', 'ring-2', 'ring-3', 'logo'];
const graphics = {};
for (const name of staticNames) {
  const result = await fetchImage(`https://monopo.london/team/${name}.png`, `public/team/${name}`);
  dimensions.push(result);
  graphics[name] = { src: result.publicPath, width: result.width, height: result.height };
}

// 2. Team member portraits
const members = [];
for (const m of rawMembers) {
  const imgUrl = m.data.image.retina?.url || m.data.image.url;
  const result = await fetchImage(imgUrl, `public/team/members/${m.uid}`);
  const blurDataURL = await fetchBlurDataUrl(m.data.image.thumb?.url);
  dimensions.push(result);
  members.push({
    uid: m.uid,
    name: m.data.name[0].text,
    roles: m.data.roles.map(r => r.label),
    image: {
      src: result.publicPath,
      width: result.width,
      height: result.height,
      blurDataURL,
      alt: m.data.name[0].text,
    },
  });
}

// 3. Editorial & gallery images
async function grabField(field, destBase, alt) {
  const result = await fetchImage(field.retina?.url || field.url, destBase);
  const blurDataURL = await fetchBlurDataUrl(field.thumb?.url);
  dimensions.push(result);
  return { src: result.publicPath, width: result.width, height: result.height, blurDataURL, alt };
}

const weAreImage = await grabField(doc.we_are_image, 'public/team/we-are', 'monopo london team');
const tokyoImage = await grabField(doc.tokyo_founders_image, 'public/team/tokyo-founders', 'Yoshiyuki Sasaki and Shun Okada');
const londonImage = await grabField(doc.london_founders_image, 'public/team/london-founders', 'Mélanie Hubert-Crozet and Mattijs Devroedt');
const communityImage = await grabField(doc.community_image, 'public/team/community', 'monopo creative community');

const studioGallery = [];
for (let i = 0; i < doc.studio_gallery.length; i++) {
  studioGallery.push(await grabField(doc.studio_gallery[i].image, `public/team/studio-0${i + 1}`, `monopo london Spitalfields studio ${i + 1}`));
}

await writeFile('.reference/team/asset-dimensions.json', JSON.stringify(dimensions, null, 2));

const parseGradient = (html) => {
  const get = (attr) => html.match(new RegExp(`\\b${attr}="([^"]+)"`))?.[1] || '';
  const pair = (attr) => get(attr).split(',').map(Number);
  return {
    color1: get('color1'),
    color2: get('color2'),
    color3: get('color3'),
    color4: get('color4'),
    colorSize: Number(get('colorsize')),
    colorSpacing: Number(get('colorspacing')),
    colorRotation: Number(get('colorrotation')),
    colorSpread: Number(get('colorspread')),
    colorOffset: pair('coloroffset'),
    displacement: Number(get('displacement')),
    seed: Number(get('seed')),
    transformPosition: pair('position'),
    zoom: Number(get('zoom')),
    spacing: Number(get('spacing') || '5'),
  };
};

const data = {
  metaTitle: doc.meta_title,
  metaDescription: doc.meta_description,
  hero: {
    lineOne: doc.title[0].line_one[0].text,
    lineTwo: doc.title[0].line_two[0].text,
    lineThree: doc.title[0].line_three[0].text,
    baseline: doc.baseline,
    introText: doc.introduction_text.map(p => p.text),
    gradient: parseGradient(doc.gradient),
  },
  membersTitle: doc.members_title[0].text,
  members,
  weAre: {
    lines: [
      { text: doc.we_are_title[0].line_one, image: graphics['all-1'] },
      { text: doc.we_are_title[0].line_two, image: graphics['all-2'] },
      { text: doc.we_are_title[0].line_three, image: graphics['all-3'] },
      { text: doc.we_are_title[0].line_four, image: graphics['all-4'] },
    ],
    mobileImage: weAreImage,
    baseline: doc.we_are_baseline,
    paragraphs: doc.we_are_text.map(p => p.text),
  },
  tokyoFounders: {
    date: doc.tokyo_founders_date,
    title: doc.tokyo_founders_title[0].text,
    names: doc.tokyo_founders.map(f => f.name),
    paragraphs: doc.tokyo_founders_text.map(p => p.text),
    image: tokyoImage,
  },
  londonFounders: {
    date: doc.london_founders_date,
    title: doc.london_founders_title[0].text,
    names: doc.london_founders.map(f => f.name),
    paragraphs: doc.london_founders_text.map(p => p.text),
    image: londonImage,
  },
  network: {
    rings: [graphics['ring-1'], graphics['ring-2'], graphics['ring-3']],
    logo: graphics.logo,
    places: doc.places.map(p => ({
      text: p.number_of_members[0].text,
      linkLabel: p.link_label || null,
      linkUrl: p.link?.url || null,
    })),
  },
  community: {
    title: doc.community_title[0].text,
    paragraphs: doc.community_text.map(p => p.text),
    list: doc.community_list.map(item => item.label),
    image: communityImage,
  },
  studio: {
    title: doc.studio_title[0].text,
    gallery: studioGallery,
  },
  jobs: {
    title: doc.jobs_title[0].text,
    careers: {
      title: doc.careers_title[0].text,
      blocks: doc.careers_paragraph,
    },
    freelance: {
      title: doc.freelance_title[0].text,
      blocks: doc.freelance_paragraph,
    },
  },
};

await writeFile('public/team/data.json', JSON.stringify(data, null, 2));
console.log(`Downloaded ${dimensions.length} /team assets:`, dimensions.map(d => `${path.basename(d.file)}(${d.width}x${d.height})`).join(', '));
