// A formula lab is data: inputs, a calculation and the text of the practical.
export interface Param { key: string; label: string; unit: string; min: number; max: number; step: number; value: number }
export type Values = Record<string, number>;
/** [label, value, unit] */
export type Result = [string, number | string, string];

export interface FormulaSpec {
  id: string;
  title: string;
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced';
  tags: string[];
  description: string;
  params: Param[];
  calc: (p: Values) => Result[];
  /** input swept on the x axis and index of the result plotted against it */
  graph: [string, number];
  aim: string;
  theory: string;
}

/** params are written as "key|label|unit|min|max|step|default" */
export function lab(
  id: string, title: string, difficulty: FormulaSpec['difficulty'], tags: string, description: string,
  params: string[], calc: FormulaSpec['calc'], graph: [string, number], aim: string, theory: string,
): FormulaSpec {
  return {
    id, title, difficulty, tags: tags.split(', '), description, calc, graph, aim, theory,
    params: params.map(s => {
      const [key, label, unit, min, max, step, value] = s.split('|');
      return { key, label, unit, min: +min, max: +max, step: +step, value: +value };
    }),
  };
}

export const G = 9.81;
export const rad = (deg: number) => (deg * Math.PI) / 180;
export const deg = (r: number) => (r * 180) / Math.PI;
