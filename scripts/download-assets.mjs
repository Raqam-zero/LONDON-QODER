import { readFile, writeFile, mkdir } from 'node:fs/promises';
const html = await readFile('.reference/index.html','utf8');
const capture = JSON.parse(await readFile('.firecrawl/design-reference.json','utf8'));
await mkdir('public/fonts',{recursive:true});
await mkdir('public/images',{recursive:true});
const assets = [
  ...['Roobert-Regular','Roobert-RegularItalic','Roobert-SemiBold','Roobert-SemiBoldItalic','Roobert-Bold','Roobert-BoldItalic','NotoSansCJKjp-Regular'].map(name=>({url:`https://monopo.london/fonts/${name}.woff2`,file:`public/fonts/${name}.woff2`,type:'font'})),
  {url:'https://monopo.london/footer-circles.svg',file:'public/images/footer-circles.svg',type:'svg'},
  {url:'https://monopo.london/arrow_scroll.png',file:'public/images/arrow-scroll.png',type:'image'},
  {url:'https://monopo.london/favicon/favicon-32x32.png',file:'public/favicon.png',type:'image'},
];
const names=['yonex-ezone','onitsuka-tiger','nkora-coffee','barbour-wallace-gromit'];
const covers=[...new Set([...html.matchAll(/https:\/\/images\.prismic\.io\/monopolondon\/[^"<>\s]+/g)].map(m=>m[0].replaceAll('&amp;','&')).filter(x=>/Cover|HPcover|Homepage-Cover/.test(x)).map(x=>x.split('?')[0]))].map(x=>`${x}?auto=format`);
covers.forEach((url,i)=>assets.push({url,file:`public/images/${names[i]||'project-'+i}.${url.includes('.png')?'png':'jpg'}`,type:'image'}));
const logo=decodeURIComponent(capture.branding.images.logo.split(',').slice(1).join(','));
await writeFile('public/images/monopo-logo.svg',logo);
assets.push({url:'inline SVG from production header',file:'public/images/monopo-logo.svg',type:'svg',width:158,height:27.81,viewBox:'0 0 926.2 163'});
await Promise.all(assets.filter(a=>a.url.startsWith('https:')).map(async asset=>{
  const response=await fetch(asset.url);
  if(!response.ok) throw new Error(`${response.status} ${asset.url}`);
  const buffer=Buffer.from(await response.arrayBuffer());
  await writeFile(asset.file,buffer);
  asset.bytes=buffer.length;
  asset.mime=response.headers.get('content-type');
  if(asset.type==='svg') {
    const text=buffer.toString(); asset.viewBox=text.match(/viewBox="([^"]+)"/)?.[1];
    asset.width=Number(text.match(/width="([\d.]+)"/)?.[1]);asset.height=Number(text.match(/height="([\d.]+)"/)?.[1]);
  }
}));
await writeFile('.reference/assets.json',JSON.stringify(assets,null,2));
console.log(JSON.stringify(assets,null,2));
