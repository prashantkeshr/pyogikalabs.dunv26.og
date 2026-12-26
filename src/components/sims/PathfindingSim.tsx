import { useEffect, useState } from 'react';
import LabReport from '../LabReport';
import { search, type Algo } from '../../lib/grid';

const COLS = 21, ROWS = 13, START = 6 * COLS + 2, GOAL = 6 * COLS + 18;
const wall = () => Array.from({ length: COLS * ROWS }, (_, i) => i !== START && i !== GOAL && i % COLS === 10 && i > 2 * COLS && i < 11 * COLS);

export default function PathfindingSim() {
  const [walls, setWalls] = useState(wall);
  const [algo, setAlgo] = useState<Algo>('BFS');
  const [shown, setShown] = useState(Infinity);
  const { order, path } = search(walls, COLS, START, GOAL, algo);
  const visited = new Set(order.slice(0, shown));
  const finished = shown >= order.length;
  const onPath = new Set(finished ? path : []);

  useEffect(() => {
    if (finished) return;
    const id = setTimeout(() => setShown(s => s + 3), 20);
    return () => clearTimeout(id);
  }, [shown, finished]);

  const results = (['BFS', 'DFS', 'Dijkstra'] as Algo[]).map(a => ({ a, ...search(walls, COLS, START, GOAL, a) }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {(['BFS', 'DFS', 'Dijkstra'] as Algo[]).map(a => <button key={a} onClick={() => { setAlgo(a); setShown(0); }} className={`px-3 py-1.5 text-sm rounded-lg border ${algo === a ? 'border-orange-500/60 text-orange-300 bg-orange-500/10' : 'border-slate-700 text-slate-400'}`}>{a}</button>)}
        <button onClick={() => setShown(0)} className="px-4 py-1.5 text-sm font-semibold rounded-lg bg-orange-500 text-white">Run</button>
        <button onClick={() => { setWalls(Array.from({ length: COLS * ROWS }, (_, i) => i !== START && i !== GOAL && Math.random() < 0.28)); setShown(Infinity); }} className="px-3 py-1.5 text-sm rounded-lg border border-slate-700 text-slate-400">Random walls</button>
        <button onClick={() => { setWalls(Array(COLS * ROWS).fill(false)); setShown(Infinity); }} className="px-3 py-1.5 text-sm rounded-lg border border-slate-700 text-slate-400">Clear</button>
      </div>
      <p className="text-xs text-slate-500">Click squares to add or remove walls. Green is the start, red the goal.</p>
      <div className="grid gap-px mx-auto w-full max-w-2xl" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
        {walls.map((isWall, i) => (
          <button key={i} aria-label={`cell ${i}`} disabled={i === START || i === GOAL}
            onClick={() => { setWalls(w => w.map((v, k) => (k === i ? !v : v))); setShown(Infinity); }}
            className={`aspect-square rounded-sm ${i === START ? 'bg-emerald-500' : i === GOAL ? 'bg-red-500' : isWall ? 'bg-slate-500' : onPath.has(i) ? 'bg-yellow-400' : visited.has(i) ? 'bg-blue-500/50' : 'bg-slate-800/70'}`} />
        ))}
      </div>
      <table className="text-xs text-slate-300 w-full max-w-md">
        <thead><tr className="text-left text-slate-500"><th>Algorithm</th><th>Cells visited</th><th>Path length</th></tr></thead>
        <tbody>{results.map(r => <tr key={r.a} className="border-t border-slate-800 font-mono"><td className="py-1">{r.a}</td><td>{r.order.length}</td><td>{r.path.length ? r.path.length - 1 : 'No path'}</td></tr>)}</tbody>
      </table>
      <LabReport
        labTitle="Pathfinding Algorithms"
        aim="To compare breadth first search, depth first search and Dijkstra's algorithm on a grid."
        theory="Breadth first search explores in rings and finds a shortest path when every step costs the same. Depth first search follows one branch as far as it can and may find a long route. Dijkstra's algorithm finds cheapest paths with non-negative weights; with equal weights it behaves like breadth first search."
        apparatus={['Grid maze', 'Search visualiser']}
        variables={[{ name: 'Independent', desc: 'Algorithm and wall layout' }, { name: 'Dependent', desc: 'Cells visited and path length' }]}
        observations={results.map(r => ({ label: r.a, value: `${r.order.length} visited, path ${r.path.length ? r.path.length - 1 : 'none'}` }))}
        conclusion={path.length ? `${algo} reached the goal in ${path.length - 1} steps.` : 'The goal cannot be reached with these walls.'}
      />
    </div>
  );
}
