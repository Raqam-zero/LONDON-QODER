import { readFile, writeFile } from 'node:fs/promises';

const html = await readFile('.reference/work/index.html', 'utf8');
const decode = value => value.replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"').trim();
const items = [...html.matchAll(/<a href="(\/work\/[^"]+)" class="(c-Works-item[^"]*)"[\s\S]*?data-src="([^"]+)"[\s\S]*?data-srcset="([^"]+)"[\s\S]*?<ul class="c-Works-item-info-categories[^"]*">([\s\S]*?)<\/ul>[\s\S]*?<h3 class="c-Works-item-info-title[^"]*">([\s\S]*?)<\/h3>/g)].map(match => ({
  href: match[1],
  slug: match[1].replace('/work/', ''),
  classes: match[2],
  src: decode(match[3]),
  srcset: decode(match[4]),
  categories: [...match[5].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(item => decode(item[1])),
  title: decode(match[6]).replace(/\s+/g, ' '),
}));
const filters = [...html.matchAll(/<option value="([^"]*)">([^<]+)<\/option>/g)].map(match => ({ value: match[1], label: decode(match[2]) }));
await writeFile('.reference/work/items.json', JSON.stringify({ filters, items }, null, 2));
console.log(items.length, 'items', filters.length, 'filters');
console.log(items.map(item => `${item.slug} | ${item.categories.join(',')} | ${item.classes.replace('c-Works-item t-link js-section ', '')}`).join('\n'));
