import { readFile, writeFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const data = JSON.parse(await readFile('.reference/work/data.json', 'utf8'));
await mkdir('public/work', { recursive: true });
const assets = [];
const queue = data.projects.flatMap(project => ['image','reveal'].map(role => ({project,role,field:project[role]})));
await Promise.all(Array.from({length:6}, async () => {
  while(queue.length) {
    const {project,role,field} = queue.shift();
    const url = field.retina;
    const response = await fetch(url);
    if(!response.ok) throw new Error(`${response.status} ${url}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    const metadata = await sharp(buffer).metadata();
    const extension = metadata.format === 'jpeg' ? 'jpg' : metadata.format;
    const local = `/work/${project.uid}-${role}.${extension}`;
    await writeFile(`public${local}`, buffer);
    const placeholderResponse = await fetch(field.thumb);
    if(!placeholderResponse.ok) throw new Error(`${placeholderResponse.status} ${field.thumb}`);
    const placeholder = Buffer.from(await placeholderResponse.arrayBuffer());
    assets.push({local,source:url,width:metadata.width,height:metadata.height,bytes:buffer.length});
    project[role] = {src:local,width:metadata.width,height:metadata.height,blurDataURL:`data:${placeholderResponse.headers.get('content-type')};base64,${placeholder.toString('base64')}`};
  }
}));
const catalog = {
  title:data.title,paragraph:data.paragraph,categories:data.categories,
  projects:data.projects.map(({uid,title,categories,image,reveal})=>({uid,title,categories,image,reveal})),
  collections:data.collections.map(({subtitle,title,projects})=>({subtitle,title,projects:projects.map(project=>project.uid)})),
};
const html = await readFile('.reference/work/markup.html','utf8');
const refresh = html.match(/<svg[^>]*viewBox="0 0 53\.929 61\.238"[\s\S]*?<\/svg>/)?.[0];
if(refresh) await writeFile('public/work/refresh.svg',refresh);
await writeFile('public/work/catalog.json', JSON.stringify(catalog,null,2));
await writeFile('public/work/assets.json', JSON.stringify(assets.sort((a,b)=>a.local.localeCompare(b.local)),null,2));
console.log(`Downloaded ${assets.length} original images, ${assets.reduce((sum,asset)=>sum+asset.bytes,0)} bytes; dimensions:`,[...new Set(assets.map(a=>`${a.width}×${a.height}`))]);
