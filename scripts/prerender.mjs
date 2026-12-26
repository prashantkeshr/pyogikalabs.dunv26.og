// Writes real HTML for /labs and /lab/:id so GitHub Pages answers 200 with per-page metadata.
import { build } from 'esbuild';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const BASE = 'https://practiclelab.dhurta.org';
const tmp = 'dist/.prerender.mjs';

await build({
  stdin: { contents: "export { LABS } from './src/data/labs'; export { LAB_META } from './src/hooks/useSEO'; export { FORMULA_LABS } from './src/labs'; export { SUBJECTS, SUBJECT_IDS } from './src/data/subjects';", resolveDir: '.', loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: tmp, external: ['react'], logLevel: 'warning',
});
const { LABS, LAB_META, FORMULA_LABS, SUBJECTS, SUBJECT_IDS } = await import(`../${tmp}`);
await rm(tmp);

const content = JSON.parse(await readFile('src/data/labContent.json', 'utf8'));
const notes = JSON.parse(await readFile('src/data/labNotes.json', 'utf8'));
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

const link = l => `<li><a href="/lab/${l.id}">${esc(l.title)}</a> ${esc(l.description)}</li>`;
const list = items => `<ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;

function labBody(lab, meta) {
  const c = content[lab.id] ?? FORMULA_LABS[lab.id];
  const related = live.filter(l => l.subject === lab.subject && l.id !== lab.id).slice(0, 8);
  return `<main><h1>${esc(lab.title)}</h1><p>${esc(meta.description)}</p>${list(meta.teaches)}<p>${esc(lab.syllabus.join(', '))}</p>`
    + `<h2>About the ${esc(lab.title)} experiment</h2><p>${esc(c.aim)}</p><h2>Theory and formulas</h2><p style="white-space:pre-line">${esc(c.theory)}</p>`
    + (notes[lab.id] ? `<p>${esc(notes[lab.id])}</p>` : '')
    + (c.apparatus ? `<h2>Apparatus</h2>${list(c.apparatus)}` : '')
    + (c.variables ? `<h2>Variables</h2>${list(c.variables.map(v => `${v.name}: ${v.desc}`))}` : '')
    + `<h2>Related ${esc(SUBJECTS[lab.subject].label)} labs</h2><ul>${related.map(link).join('')}</ul><a href="/labs">All labs</a></main>`;
}

for (const lab of live) {
  const meta = LAB_META[lab.id];
  if (!meta) throw new Error(`prerender: no LAB_META for ${lab.id}`);
  const path = `/lab/${lab.id}`;
  await writeFile(`dist${path}.html`, page({
    path,
    title: `${lab.title} – Free Online Virtual Lab | Prayogika`,
    description: meta.description,
    schemas: [
      ['lab-breadcrumb', crumbs([['Home', '/'], ['Labs', '/labs'], [lab.title, path]])],
      ['lab-learning-resource', {
        '@context': 'https://schema.org', '@type': 'LearningResource', name: lab.title, description: meta.description,
        url: BASE + path, learningResourceType: 'Simulation', educationalLevel: meta.educationalLevel,
        teaches: meta.teaches, about: meta.subject, isAccessibleForFree: true, inLanguage: 'en',
      }],
    ],
    body: labBody(lab, meta),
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

// home page: keep its own head tags, add crawlable text and links to every lab
const home = `<main><h1>Prayogika: free interactive science and engineering labs</h1><p>${description}</p>`
  + SUBJECT_IDS.map(s => `<h2>${esc(SUBJECTS[s].label)} labs</h2><ul>${live.filter(l => l.subject === s).map(link).join('')}</ul>`).join('')
  + '</main>';
// the structured list of labs is rebuilt so it always matches the catalogue
const itemList = {
  '@context': 'https://schema.org', '@type': 'ItemList', name: 'Prayogika interactive labs', url: `${BASE}/labs`, numberOfItems: live.length,
  itemListElement: live.map((l, i) => ({ '@type': 'ListItem', position: i + 1, name: l.title, url: `${BASE}/lab/${l.id}` })),
};
const homeShell = shell.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, block => block.includes('"ItemList"') ? `<script type="application/ld+json">${json(itemList)}</script>` : block);
const llms = await readFile('public/llms.txt', 'utf8');
await writeFile('dist/llms.txt', `${llms}\n## All ${live.length} labs\n\n` + live.map(l => `- [${l.title}](${BASE}/lab/${l.id}) (${SUBJECTS[l.subject].label}): ${l.description}`).join('\n') + '\n');
await writeFile('dist/index.html', homeShell.replace('<div id="root"></div>', () => `<div id="root">${home}</div>`));

// sitemap is generated so it can never miss a lab
const today = new Date().toISOString().slice(0, 10);
const entry = (path, priority) => `  <url><loc>${BASE}${path}</loc><lastmod>${today}</lastmod><priority>${priority}</priority></url>`;
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + [entry('/', '1.0'), entry('/labs', '0.9'), ...live.map(l => entry(`/lab/${l.id}`, '0.8'))].join('\n') + '\n</urlset>\n');

console.log(`prerendered /labs and ${live.length} lab pages`);
