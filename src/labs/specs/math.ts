import { deg, lab, rad } from '../engine';

const n2 = (x: number) => String(Math.round(x * 1000) / 1000);

export default [
  lab('quadratic-solver', 'Quadratic Equation Explorer', 'Foundation', 'Algebra, Roots, Parabola', 'Change coefficients and watch the roots.',
    ['a|a||0.5|5|0.5|1', 'b|b||-10|10|0.5|-3', 'c|c||-10|10|0.5|2'],
    ({ a, b, c }) => { const D = b * b - 4 * a * c, re = -b / (2 * a), k = Math.sqrt(Math.abs(D)) / (2 * a); return [['Roots', D >= 0 ? `${n2(re - k)} and ${n2(re + k)}` : `${n2(re)} ± ${n2(k)}i`, ''], ['Discriminant', D, ''], ['Vertex x', re, ''], ['Vertex y', c - b * b / (4 * a), '']]; },
    ['c', 1], 'To study the nature of the roots of ax² + bx + c = 0.', 'x = (−b ± √D)/2a with D = b² − 4ac. D > 0 gives two real roots, D = 0 one repeated root and D < 0 a complex conjugate pair.'),
  lab('triangle-solver', 'Triangle Solver', 'Foundation', 'Trigonometry, Cosine rule, Area', 'Two sides and the included angle fix a triangle.',
    ['a|Side a||1|20|0.5|7', 'b|Side b||1|20|0.5|9', 'C|Included angle|°|1|179|1|60'],
    ({ a, b, C }) => { const c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(rad(C))); const A = deg(Math.acos((b * b + c * c - a * a) / (2 * b * c))); return [['Side c', c, ''], ['Angle A', A, '°'], ['Angle B', 180 - A - C, '°'], ['Area', 0.5 * a * b * Math.sin(rad(C)), ''], ['Perimeter', a + b + c, '']]; },
    ['C', 0], 'To apply the cosine and sine rules.', 'c² = a² + b² − 2ab cos C, area = ½ab sin C, and a/sin A = b/sin B = c/sin C.'),
  lab('progressions', 'Arithmetic and Geometric Progressions', 'Foundation', 'Sequences, Series, Algebra', 'Compare linear and exponential growth.',
    ['a|First term||1|20|1|2', 'd|Common difference||-10|10|1|3', 'r|Common ratio||0.1|3|0.1|1.5', 'n|Number of terms||1|30|1|10'],
    ({ a, d, r, n }) => [['AP nth term', a + (n - 1) * d, ''], ['AP sum', n / 2 * (2 * a + (n - 1) * d), ''], ['GP nth term', a * r ** (n - 1), ''], ['GP sum', r === 1 ? a * n : a * (r ** n - 1) / (r - 1), '']],
    ['n', 3], 'To compare arithmetic and geometric progressions.', 'AP: Tn = a + (n − 1)d and Sn = n/2·(2a + (n − 1)d). GP: Tn = arⁿ⁻¹ and Sn = a(rⁿ − 1)/(r − 1).'),
  lab('permutations', 'Permutations and Combinations', 'Intermediate', 'Counting, Probability', 'Count arrangements and selections.',
    ['n|Items||1|20|1|10', 'r|Chosen||0|20|1|3'],
    ({ n, r }) => { if (r > n) return [['Combinations', 0, ''], ['Permutations', 0, '']]; let p = 1, c = 1; for (let i = 0; i < r; i++) { p *= n - i; c = c * (n - i) / (i + 1); } return [['Combinations', Math.round(c), ''], ['Permutations', p, '']]; },
    ['r', 0], 'To study the difference between permutations and combinations.', 'nPr = n!/(n − r)! counts ordered arrangements. nCr = n!/(r!(n − r)!) counts selections where order does not matter.'),
  lab('matrix-2x2', '2×2 Matrix Calculator', 'Intermediate', 'Linear algebra, Determinant, Eigenvalues', 'Determinant, inverse and eigenvalues of a matrix.',
    ['a|a (top left)||-10|10|1|2', 'b|b (top right)||-10|10|1|1', 'c|c (bottom left)||-10|10|1|1', 'd|d (bottom right)||-10|10|1|2'],
    ({ a, b, c, d }) => { const det = a * d - b * c, tr = a + d, D = tr * tr - 4 * det, k = Math.sqrt(Math.abs(D)) / 2; return [['Determinant', det, ''], ['Trace', tr, ''], ['Eigenvalues', D >= 0 ? `${n2(tr / 2 - k)} and ${n2(tr / 2 + k)}` : `${n2(tr / 2)} ± ${n2(k)}i`, ''], ['Inverse', det === 0 ? 'Does not exist' : `[${n2(d / det)}, ${n2(-b / det)}; ${n2(-c / det)}, ${n2(a / det)}]`, '']]; },
    ['a', 0], 'To compute properties of a 2×2 matrix.', 'det = ad − bc. The inverse is (1/det)[d, −b; −c, a] when det ≠ 0. Eigenvalues solve λ² − (a + d)λ + det = 0.'),
  lab('coordinate-line', 'Line Through Two Points', 'Foundation', 'Coordinate geometry, Slope, Distance', 'Slope, intercept, distance and midpoint.',
    ['x1|x1||-10|10|1|1', 'y1|y1||-10|10|1|2', 'x2|x2||-10|10|1|4', 'y2|y2||-10|10|1|8'],
    ({ x1, y1, x2, y2 }) => { const m = (y2 - y1) / (x2 - x1); return [['Distance', Math.hypot(x2 - x1, y2 - y1), ''], ['Slope', x1 === x2 ? 'Vertical line' : m, ''], ['y intercept', x1 === x2 ? 'None' : y1 - m * x1, ''], ['Midpoint', `(${n2((x1 + x2) / 2)}, ${n2((y1 + y2) / 2)})`, '']]; },
    ['x2', 0], 'To study straight lines in coordinate geometry.', 'Slope m = (y₂ − y₁)/(x₂ − x₁), line y = mx + c, distance √(Δx² + Δy²) and midpoint ((x₁ + x₂)/2, (y₁ + y₂)/2).'),
  lab('solids', 'Surface Area and Volume of Solids', 'Foundation', 'Mensuration, Cylinder, Cone, Sphere', 'Compare a cylinder, cone and sphere of the same radius.',
    ['r|Radius|cm|1|20|0.5|7', 'h|Height|cm|1|40|0.5|14'],
    ({ r, h }) => [['Cylinder volume', Math.PI * r * r * h, 'cm³'], ['Cone volume', Math.PI * r * r * h / 3, 'cm³'], ['Sphere volume', 4 / 3 * Math.PI * r ** 3, 'cm³'], ['Cylinder total surface', 2 * Math.PI * r * (r + h), 'cm²'], ['Cone total surface', Math.PI * r * (r + Math.hypot(r, h)), 'cm²'], ['Sphere surface', 4 * Math.PI * r * r, 'cm²']],
    ['r', 0], 'To study the mensuration of common solids.', 'Cylinder V = πr²h, cone V = πr²h/3, sphere V = 4πr³/3. The cone’s slant height is √(r² + h²).'),
];
