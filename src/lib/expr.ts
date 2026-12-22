// Small maths-expression parser. ^ and ** bind tighter than a leading minus, so -x^2 = -(x^2).
type Vars = Record<string, number>;
type Node = (v: Vars) => number;

const FUNCS: Record<string, (...a: number[]) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs, sqrt: Math.sqrt,
  exp: Math.exp, ln: Math.log, log: Math.log10, pow: Math.pow,
};
const CONSTS: Vars = { pi: Math.PI, PI: Math.PI, e: Math.E };

export function compileExpr(src: string, vars: string[], overrides: typeof FUNCS = {}): (v: Vars) => number {
  const funcs = { ...FUNCS, ...overrides };
  const tokens = src.replace(/Math\./g, '').match(/\d*\.?\d+(?:[eE][+-]?\d+)?|[A-Za-z_]\w*|\*\*|\S/g) ?? [];
  let pos = 0;
  const peek = () => tokens[pos];
  const eat = (t: string) => { if (tokens[pos] !== t) throw new Error(`expected ${t}`); pos++; };

  function sum(): Node {
    let left = product();
    while (peek() === '+' || peek() === '-') {
      const op = tokens[pos++], l = left, r = product();
      left = op === '+' ? v => l(v) + r(v) : v => l(v) - r(v);
    }
    return left;
  }
  function product(): Node {
    let left = unary();
    while (peek() === '*' || peek() === '/') {
      const op = tokens[pos++], l = left, r = unary();
      left = op === '*' ? v => l(v) * r(v) : v => l(v) / r(v);
    }
    return left;
  }
  function unary(): Node {
    if (peek() === '-') { pos++; const n = unary(); return v => -n(v); }
    if (peek() === '+') { pos++; return unary(); }
    return power();
  }
  function power(): Node {
    const base = atom();
    if (peek() === '^' || peek() === '**') { pos++; const exp = unary(); return v => Math.pow(base(v), exp(v)); }
    return base;
  }
  function atom(): Node {
    const t = tokens[pos++];
    if (t === undefined) throw new Error('unexpected end');
    if (t === '(') { const n = sum(); eat(')'); return n; }
    if (/^[\d.]/.test(t)) { const n = Number(t); if (Number.isNaN(n)) throw new Error('bad number'); return () => n; }
    if (Object.prototype.hasOwnProperty.call(funcs, t)) {
      eat('(');
      const args = [sum()];
      while (peek() === ',') { pos++; args.push(sum()); }
      eat(')');
      const f = funcs[t];
      return v => f(...args.map(a => a(v)));
    }
    if (vars.includes(t)) return v => v[t];
    if (Object.prototype.hasOwnProperty.call(CONSTS, t)) return () => CONSTS[t];
    throw new Error(`unknown name ${t}`);
  }

  try {
    const root = sum();
    if (pos !== tokens.length) throw new Error('unexpected input');
    return root;
  } catch {
    return () => NaN;
  }
}
