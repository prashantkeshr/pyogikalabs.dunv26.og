// Collects each lab's aim, theory, apparatus and variables from the <LabReport> in its sim,
// so the lab page and the prerendered HTML show the same text. Run before the build.
import { readFile, writeFile } from 'node:fs/promises';
import ts from 'typescript';

const labPage = await readFile('src/pages/LabPage.tsx', 'utf8');
const sims = [...labPage.matchAll(/'([a-z0-9-]+)':\s*lazy\(\(\) => import\('@\/components\/sims\/(\w+)'\)\)/g)];

// Static value of a JSX attribute; lines that depend on runtime state are dropped.
function value(node) {
  if (!node) return undefined;
  if (ts.isJsxExpression(node)) return value(node.expression);
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(value).filter(Boolean);
  if (ts.isObjectLiteralExpression(node)) {
    const entries = node.properties.filter(ts.isPropertyAssignment).map(p => [p.name.getText(), value(p.initializer)]);
    return entries.every(([, v]) => v !== undefined) ? Object.fromEntries(entries) : undefined;
  }
  if (ts.isTemplateExpression(node)) {
    const text = node.head.text + node.templateSpans.map(s => '\u0000' + s.literal.text).join('');
    return text.split('\n').filter(line => !line.includes('\u0000')).join('\n');
  }
  return undefined;
}

const content = {};
const missing = [];
for (const [, id, file] of sims) {
  const path = `src/components/sims/${file}.tsx`;
  const source = ts.createSourceFile(path, await readFile(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = node => {
    if (ts.isJsxSelfClosingElement(node) && node.tagName.getText() === 'LabReport') {
      const attrs = Object.fromEntries(node.attributes.properties.filter(ts.isJsxAttribute).map(a => [a.name.getText(), a.initializer]));
      content[id] = Object.fromEntries(['aim', 'theory', 'apparatus', 'variables'].map(k => [k, value(attrs[k])]).filter(([, v]) => v?.length));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (!content[id]?.aim || !content[id]?.theory) missing.push(id);
}

if (missing.length) throw new Error(`lab-content: no fixed aim/theory for ${missing.join(', ')}`);
await writeFile('src/data/labContent.json', JSON.stringify(content, null, 1) + '\n');
console.log(`collected text for ${Object.keys(content).length} labs`);
