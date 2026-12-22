// Writes real HTML for /labs and /lab/:id so GitHub Pages answers 200 with per-page metadata.
import { build } from 'esbuild';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const BASE = 'https://practiclelab.dhurta.org';
const tmp = 'dist/.prerender.mjs';

await build({
  stdin: { contents: "export { LABS } from './src/data/labs'; export { LAB_META } from './src/hooks/useSEO';", resolveDir: '.', loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: tmp, external: ['react'], logLevel: 'warning',
});
const { LABS, LAB_META } = await import(`../${tmp}`);
await rm(tmp);

const shell = await readFile('dist/index.html', 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');

function page({ path, title, description, schemas, body }) {
  const url = BASE + path;
  const swap = (html, re, value) => {
    if (!re.test(html)) throw new Error(`prerender: ${re} not found in index.html`);
    return html.replace(re, (_, a, b) => a + value + b);
  };
  let html = shell.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  html = swap(html, /(<title>)[\s\S]*?(<\/title>)/, esc(title));
  for (const key of ['name="description"', 'property="og:description"', 'name="twitter:description"'])
    html = swap(html, new RegExp(`(<meta ${key} content=")[^"]*(")`), esc(description));
  for (const key of ['property="og:title"', 'name="twitter:title"'])
    html = swap(html, new RegExp(`(<meta ${key} content=")[^"]*(")`), esc(title));
  html = swap(html, /(<meta property="og:url" content=")[^"]*(")/, url);
  html = swap(html, /(<link rel="canonical" href=")[^"]*(")/, url);
  html = html.replace(/(<link rel="alternate" hreflang="[^"]*" href=")[^"]*(")/g, `$1${url}$2`);
  const tags = schemas.map(([id, s]) => `<script type="application/ld+json" id="jsonld-${id}">${json(s)}</script>`).join('\n');
  html = html.replace('</head>', () => `${tags}\n</head>`);
  return swap(html, /(<div id="root">)(<\/div>)/, body);
}

const crumbs = items => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: BASE + path })),
});

const live = LABS.filter(l => l.available);
await mkdir('dist/lab', { recursive: true });

for (const lab of live) {
  const meta = LAB_META[lab.id];
  if (!meta) throw new Error(`prerender: no LAB_META for ${lab.id}`);
  const path = `/lab/${lab.id}`;
  await writeFile(`dist${path}.html`, page({
    path,
    title: `${lab.title} | Prayogika`,
    description: meta.description,
    schemas: [
      ['lab-breadcrumb', crumbs([['Home', '/'], ['Labs', '/labs'], [lab.title, path]])],
      ['lab-learning-resource', {
        '@context': 'https://schema.org', '@type': 'LearningResource', name: lab.title, description: meta.description,
        url: BASE + path, learningResourceType: 'Simulation', educationalLevel: meta.educationalLevel,
        teaches: meta.teaches, about: meta.subject, isAccessibleForFree: true, inLanguage: 'en',
      }],
    ],
    body: `<main><h1>${esc(lab.title)}</h1><p>${esc(meta.description)}</p><ul>${meta.teaches.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p>${esc(lab.syllabus.join(', '))}</p><a href="/labs">All labs</a></main>`,
  }));
}

const description = `Browse all ${live.length} free interactive labs in Physics, Chemistry, Biology and Mathematics. No login required.`;
await writeFile('dist/labs.html', page({
  path: '/labs',
  title: 'All Science Labs | Prayogika',
  description,
  schemas: [['labs-breadcrumb', crumbs([['Home', '/'], ['Labs', '/labs']])]],
  body: `<main><h1>All Science Labs</h1><p>${description}</p><ul>${live.map(l => `<li><a href="/lab/${l.id}">${esc(l.title)}</a> ${esc(l.description)}</li>`).join('')}</ul></main>`,
}));

console.log(`prerendered /labs and ${live.length} lab pages`);
