import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const payload = JSON.parse(await readFile('.reference/services/payload.json', 'utf8'));
const doc = payload.data.data[0].document;

await mkdir('public/services/logos', { recursive: true });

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
  if (chunk === 'VP8 ') {
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8X') {
    return {
      width: 1 + buf.readUIntLE(24, 3),
      height: 1 + buf.readUIntLE(27, 3),
    };
  }
  throw new Error(`Unsupported WebP chunk: ${chunk}`);
}

function getDimensions(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50) return { format: 'png', ...pngSize(buf) };
  if (buf[0] === 0xff && buf[1] === 0xd8) return { format: 'jpeg', ...jpegSize(buf) };
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return { format: 'webp', ...webpSize(buf) };
  throw new Error('Unknown image format');
}

async function fetchImage(url, destBase, forceExt) {
  // Remove auto=format or request clean format via Accept header so we get JPEG/PNG cleanly
  const res = await fetch(url, { headers: { Accept: 'image/png,image/jpeg,*/*' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const info = getDimensions(buf);
  const ext = forceExt || (info.format === 'jpeg' ? 'jpg' : info.format);
  const filePath = `${destBase}.${ext}`;
  await writeFile(filePath, buf);
  return { file: filePath, publicPath: `/${filePath.replace(/^public\//, '')}`, bytes: buf.length, ...info, source: url };
}

async function fetchBlurDataUrl(url) {
  const res = await fetch(url, { headers: { Accept: 'image/jpeg,image/png,*/*' } });
  if (!res.ok) return '';
  const type = res.headers.get('content-type') || 'image/jpeg';
  const buf = Buffer.from(await res.arrayBuffer());
  return `data:${type};base64,${buf.toString('base64')}`;
}

const dimensions = [];

const team = await fetchImage(doc.call_us_one_image.retina.url, 'public/services/team');
team.blurDataURL = await fetchBlurDataUrl(doc.call_us_one_image.thumb.url);
dimensions.push(team);

const yonex = await fetchImage(doc.call_us_two_image.retina.url, 'public/services/yonex-showcase');
yonex.blurDataURL = await fetchBlurDataUrl(doc.call_us_two_image.thumb.url);
dimensions.push(yonex);

const cas = await fetchImage(doc.call_us_three_image.retina.url, 'public/services/cas-showcase');
cas.blurDataURL = await fetchBlurDataUrl(doc.call_us_three_image.thumb.url);
dimensions.push(cas);

const logoNames = [
  ['yonex', 'Yonex'],
  ['musiversal', 'Musiversal'],
  ['jfoodo', 'JFOODO'],
  ['yamaha', 'Yamaha'],
  ['cas', 'Cellular Agriculture Society'],
  ['canada-goose', 'Canada Goose'],
  ['onefinestay', 'onefinestay'],
  ['third', 'Third'],
  ['apeiron', 'Apeiron'],
];

const logos = [];
for (let i = 0; i < doc.clients.length; i++) {
  const [slug, name] = logoNames[i];
  const client = doc.clients[i].logo;
  const result = await fetchImage(client.retina.url, `public/services/logos/${slug}`);
  dimensions.push(result);
  logos.push({
    slug,
    name,
    src: result.publicPath,
    width: result.width,
    height: result.height,
    displayWidth: client.dimensions.width,
    displayHeight: client.dimensions.height,
  });
}

// Copy circles-white.json into public/services/
const lottieRaw = await readFile('.reference/services/circles-white.json', 'utf8');
await writeFile('public/services/circles-white.json', lottieRaw);
const lottieJson = JSON.parse(lottieRaw);
dimensions.push({
  file: 'public/services/circles-white.json',
  publicPath: '/services/circles-white.json',
  bytes: Buffer.byteLength(lottieRaw),
  format: 'lottie-json',
  width: lottieJson.w,
  height: lottieJson.h,
  frames: lottieJson.op,
  fps: lottieJson.fr,
  source: 'https://monopo.london/circles/white.json',
});

await writeFile('.reference/services/asset-dimensions.json', JSON.stringify(dimensions, null, 2));

// Build structured public/services/data.json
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
    baseline: doc.baseline,
    gradient: parseGradient(doc.gradient),
  },
  intro: {
    text: doc.introduction_text.map(p => p.text),
    ctaLabel: doc.link_label_works,
    pillars: [
      { number: '01', title: doc.service_one_title[0].text, items: doc.service_one_list.map(i => i.label) },
      { number: '02', title: doc.service_two_title[0].text, items: doc.service_two_list.map(i => i.label) },
      { number: '03', title: doc.service_three_title[0].text, items: doc.service_three_list.map(i => i.label) },
    ],
  },
  citiesText: 'new york ↔ london ↔ tokyo ↔ new york ↔ london ↔ tokyo ↔ new york ↔ london ↔ tokyo ',
  callUs: {
    one: {
      title: doc.call_us_one_title[0].text,
      baseline: doc.call_us_one_baseline,
      paragraphs: doc.call_us_one_text.map(p => p.text),
      teamLabel: doc.link_label_team,
      credits: 'Monopo London ©2021',
      image: { src: team.publicPath, width: team.width, height: team.height, blurDataURL: team.blurDataURL, alt: 'monopo london team' },
    },
    two: {
      title: doc.call_us_two_title[0].text,
      baseline: doc.call_us_two_baseline,
      paragraphs: doc.call_us_two_text.map(p => p.text),
      quote: doc.call_us_two_quote.map(p => p.text),
      quoteAuthor: doc.call_us_two_quote_author.map(p => p.text),
      projectSlug: doc.call_us_two_image_link.uid,
      image: { src: yonex.publicPath, width: yonex.width, height: yonex.height, blurDataURL: yonex.blurDataURL, alt: 'Yonex Astrox 88 S/D campaign' },
    },
    three: {
      title: doc.call_us_three_title[0].text,
      baseline: doc.call_us_three_baseline,
      paragraphs: doc.call_us_three_text.map(p => p.text),
      quote: doc.call_us_three_quote.map(p => p.text),
      quoteAuthor: doc.call_us_three_quote_author.map(p => p.text),
      image: { src: cas.publicPath, width: cas.width, height: cas.height, blurDataURL: cas.blurDataURL, alt: 'Cellular Agriculture Society showcase' },
    },
  },
  clients: {
    title: doc.clients_title[0].text,
    logos,
  },
  awards: {
    title: doc.awards_title[0].text,
    baseline: doc.awards_baseline,
    items: doc.awards.map(a => ({
      date: a.date,
      type: a.type,
      name: a.name,
      url: a.link.url,
    })),
  },
  contact: {
    title: doc.contact_title[0].text,
    text: doc.contact_text.map(p => p.text),
    emailLabel: doc.contact_email[0].label,
    emailHref: doc.contact_email[0].link.url,
    ctaLabel: doc.link_label_contact,
  },
};

await writeFile('public/services/data.json', JSON.stringify(data, null, 2));
console.log('Downloaded assets:', dimensions.map(d => `${path.basename(d.file)} (${d.width}x${d.height}, ${d.format})`).join(', '));
