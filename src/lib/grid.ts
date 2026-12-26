export type Algo = 'BFS' | 'DFS' | 'Dijkstra';

/** Searches a grid of walls (true) and returns cells in the order visited plus the path found. */
export function search(walls: boolean[], cols: number, start: number, goal: number, algo: Algo) {
  const rows = walls.length / cols;
  const parent = new Map<number, number>([[start, -1]]);
  const order: number[] = [], done = new Set<number>();
  const frontier = [start];
  while (frontier.length) {
    // every step costs 1, so Dijkstra visits cells in the same order as breadth first search
    const cell = algo === 'DFS' ? frontier.pop()! : frontier.shift()!;
    if (done.has(cell)) continue;
    done.add(cell);
    order.push(cell);
    if (cell === goal) break;
    const r = Math.floor(cell / cols), c = cell % cols;
    for (const [dr, dc] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
      const nr = r + dr, nc = c + dc, next = nr * cols + nc;
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || walls[next] || done.has(next)) continue;
      if (algo === 'DFS' || !parent.has(next)) parent.set(next, cell);
      frontier.push(next);
    }
  }
  const path: number[] = [];
  if (done.has(goal)) for (let c = goal; c !== -1; c = parent.get(c)!) path.unshift(c);
  return { order, path };
}
