import { readFile, writeFile } from 'node:fs/promises';
import vm from 'node:vm';

const payloadSource = await readFile('.reference/work/payload.js', 'utf8');
let payload;
vm.runInNewContext(payloadSource, { __NUXT_JSONP__: (_route, value) => { payload = value; } });
const stateSource = await readFile('.reference/work/state.js', 'utf8');
const stateContext = { window: {} };
vm.runInNewContext(stateSource, stateContext);
const state = stateContext.window.__NUXT__;
const document = payload.data[0].document;
const stateDocument = state.data?.[0]?.document;
const image = field => field && ({ url: field.url, retina: field.retina?.url, thumb: field.thumb?.url, dimensions: field.dimensions, retinaDimensions: field.retina?.dimensions, thumbDimensions: field.thumb?.dimensions });
const project = entry => entry && ({
  uid: entry.uid,
  title: entry.data?.title?.map(part => part.text).join(''),
  categories: entry.data?.categories?.map(item => item.category.uid),
  visibility: entry.data?.visibility,
  image: image(entry.data?.thumbnail?.[0]?.image),
  reveal: image(entry.data?.thumbnail?.[0]?.image_reveal),
});
const projects = (state.state?.projects || []).map(project);
const categories = (state.state?.categories || []).map(category => ({ uid: category.uid, name: category.data.name.map(part => part.text).join('') }));
const result = {
  payloadGradient: document.gradient,
  stateGradient: stateDocument?.gradient,
  subtitle: document.subtitle?.map(part => part.text).join(''),
  title: document.title.map(part => part.text).join(''),
  paragraph: document.paragraph.map(part => part.text).join('\n'),
  collections: document.collections.map(collection => ({
    subtitle: collection.collection_subtitle.map(part => part.text).join(''),
    title: collection.collection_title.map(part => part.text).join(''),
    projects: [collection.collection_project_one, collection.collection_project_two, collection.collection_project_three].map(project),
  })),
  categories,
  projects,
};
await writeFile('.reference/work/data.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify({ payloadGradient: result.payloadGradient, stateGradient: result.stateGradient, subtitle: result.subtitle, categories, collections: result.collections.map(c => [c.subtitle, c.title, c.projects.map(p => p?.uid)]), projectCount: projects.length, hidden: projects.filter(p => !p.visibility).map(p => p.uid), sample: projects[0] }, null, 2));
