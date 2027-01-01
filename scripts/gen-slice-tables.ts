/**
 * Prints the cubie tables of M E S x y z (and re-derives U R F D L B) from pure 3D geometry.
 * Run:  npm run gen:tables
 * The output was pasted into src/model/moves.ts; tests/moves.test.ts re-checks it forever.
 */
import { parseFaceletsUnchecked } from '../src/model/facelets';
import { geoApply, SOLVED_FACELETS } from '../tests/helpers/geometry';

for (const base of ['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S', 'x', 'y', 'z']) {
  const s = parseFaceletsUnchecked(geoApply(SOLVED_FACELETS, base));
  console.log(`  ${base}: {`);
  console.log(`    cp: [${s.cp.join(', ')}],`);
  console.log(`    co: [${s.co.join(', ')}],`);
  console.log(`    ep: [${s.ep.join(', ')}],`);
  console.log(`    eo: [${s.eo.join(', ')}],`);
  console.log(`    centers: [${s.centers.join(', ')}],`);
  console.log('  },');
}
