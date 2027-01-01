import { describe, expect, it } from 'vitest';
import {
  ALL_MOVES, FACE_MOVES, applyAlgorithm, applyMove, randomState, seededRng, solvedState, toFacelets,
  type CubeState, type Move,
} from '../src/model';
import { CUBIE_POSITIONS, FACELET_LAYOUT, TURN_SPECS, inLayer, turnOf } from '../src/render/layout';
import { CubeScene } from '../src/render/CubeScene';
import { STICKERS } from './helpers/geometry';

const rng = seededRng(4242);
const rand = (n: number) => Math.floor(rng() * n);
const randomMoves = (n: number, pool: readonly Move[] = ALL_MOVES): Move[] => Array.from({ length: n }, () => pool[rand(pool.length)]);

/** Expected "world sticker -> colour" map built only from the independent test geometry. */
function expectedMap(state: CubeState): Map<string, string> {
  const f = toFacelets(state);
  const r = (v: number) => (Math.round(v * 100) / 100 + 0).toFixed(2);
  const out = new Map<string, string>();
  STICKERS.forEach((s, i) => {
    // sticker world position = cubie position + normal * (half + lift)
    const o = 0.97 / 2 + 0.004;
    const p = s.pos.map((c, k) => c + s.normal[k] * o);
    out.set(`${r(p[0])},${r(p[1])},${r(p[2])}|${s.normal.map(r).join(',')}`, f[i]);
  });
  return out;
}

const sameMap = (a: Map<string, string>, b: Map<string, string>) => {
  expect(a.size).toBe(b.size);
  for (const [k, v] of b) expect(a.get(k), k).toBe(v);
};

/** Run the animation to completion with small, uneven frame times. */
function runToIdle(scene: CubeScene, maxFrames = 100000): void {
  let n = 0;
  while (scene.busy) {
    scene.step(1 / 60 + rng() * 0.01);
    if (++n > maxFrames) throw new Error('animation never finished');
  }
}

describe('render layout', () => {
  it('matches the independent geometry for all 54 facelets', () => {
    expect(FACELET_LAYOUT).toHaveLength(54);
    FACELET_LAYOUT.forEach((slot, i) => {
      expect(slot.pos).toEqual(STICKERS[i].pos);
      expect(slot.normal).toEqual(STICKERS[i].normal);
    });
  });
  it('has 26 cubies and the right layer sizes', () => {
    expect(CUBIE_POSITIONS).toHaveLength(26);
    const count = (b: keyof typeof TURN_SPECS) => CUBIE_POSITIONS.filter((p) => inLayer(b, p)).length;
    for (const b of ['U', 'D', 'L', 'R', 'F', 'B'] as const) expect(count(b)).toBe(9);
    for (const b of ['M', 'E', 'S'] as const) expect(count(b)).toBe(8);
    for (const b of ['x', 'y', 'z'] as const) expect(count(b)).toBe(26);
  });
  it('maps notation to signed angles', () => {
    expect(turnOf('R').angle).toBeCloseTo(-Math.PI / 2);
    expect(turnOf("R'").angle).toBeCloseTo(Math.PI / 2);
    expect(turnOf('R2').angle).toBeCloseTo(-Math.PI);
  });
});

describe('CubeScene', () => {
  it('shows every sticker where the geometry says, for random states', () => {
    for (let i = 0; i < 50; i++) {
      const s = i === 0 ? solvedState() : randomState(rng);
      sameMap(new CubeScene(s).debugStickerMap(), expectedMap(s));
    }
  });

  it('animation direction and layer match the model for ALL 36 moves (pose just before the snap)', () => {
    for (let k = 0; k < 6; k++) {
      const start = k === 0 ? solvedState() : applyAlgorithm(solvedState(), randomMoves(20));
      for (const move of ALL_MOVES) {
        const after = applyMove(start, move);
        const scene = new CubeScene(start);
        let animated: Map<string, string> | null = null;
        scene.onBeforeSnap = () => (animated = scene.debugStickerMap());
        scene.enqueue(move, after);
        runToIdle(scene);
        expect(animated, move).not.toBeNull();
        sameMap(animated!, expectedMap(after)); // rotated pose == model result
        sameMap(scene.debugStickerMap(), expectedMap(after)); // snapped pose == model result
      }
    }
  }, 30_000);

  it('has zero drift after 500 animated moves (queued all at once, odd frame times)', () => {
    let model = solvedState();
    const scene = new CubeScene(model);
    for (const m of randomMoves(500)) {
      model = applyMove(model, m);
      scene.enqueue(m, model);
    }
    expect(scene.pending).toBe(500);
    runToIdle(scene);
    expect(scene.pending).toBe(0);
    expect(scene.debugMaxDrift()).toBe(0); // exact, not approximate
    sameMap(scene.debugStickerMap(), expectedMap(model));
  });

  it('has zero drift when moves arrive one at a time while earlier ones still animate', () => {
    let model = solvedState();
    const scene = new CubeScene(model);
    scene.autoBoost = false;
    for (let i = 0; i < 500; i++) {
      const m = randomMoves(1)[0];
      model = applyMove(model, m);
      scene.enqueue(m, model);
      scene.step(0.05 + rng() * 0.2); // partial progress, input keeps arriving mid-animation
      if (i % 50 === 0) expect(scene.debugMaxDrift()).toBeLessThan(10); // mid-turn poses are allowed to differ
    }
    runToIdle(scene);
    expect(scene.debugMaxDrift()).toBe(0);
    sameMap(scene.debugStickerMap(), expectedMap(model));
  });

  it('plays queued moves strictly in order and never drops any', () => {
    const scene = new CubeScene(solvedState());
    const order: string[] = [];
    scene.onMoveEnd = (m) => order.push(m);
    const moves: Move[] = ['R', "U'", 'F2', 'M', 'x', 'B', "L'"];
    let model = solvedState();
    for (const m of moves) {
      model = applyMove(model, m);
      scene.enqueue(m, model);
    }
    scene.step(0.01); // first move starts, the rest wait
    expect(scene.busy).toBe(true);
    runToIdle(scene);
    expect(order).toEqual(moves);
  });

  it('setState during an animation cancels it cleanly', () => {
    const scene = new CubeScene(solvedState());
    let model = solvedState();
    for (const m of randomMoves(5, FACE_MOVES)) {
      model = applyMove(model, m);
      scene.enqueue(m, model);
    }
    scene.step(0.1); // mid-turn
    const fresh = solvedState();
    scene.setState(fresh);
    expect(scene.busy).toBe(false);
    expect(scene.debugMaxDrift()).toBe(0);
    sameMap(scene.debugStickerMap(), expectedMap(fresh));
  });

  it('speed scales duration; a huge frame time still finishes every move', () => {
    const slow = new CubeScene(solvedState());
    const fast = new CubeScene(solvedState());
    slow.speed = 0.25;
    fast.speed = 4;
    const frames = (s: CubeScene) => {
      s.enqueue('R', applyMove(solvedState(), 'R'));
      let n = 0;
      while (s.busy) { s.step(1 / 60); n++; }
      return n;
    };
    expect(frames(slow)).toBeGreaterThan(frames(fast) * 4);

    const s = new CubeScene(solvedState());
    let model = solvedState();
    for (const m of randomMoves(10)) { model = applyMove(model, m); s.enqueue(m, model); }
    s.step(60); // a minute in one frame (background tab)
    expect(s.busy).toBe(false);
    sameMap(s.debugStickerMap(), expectedMap(model));
  });
});
