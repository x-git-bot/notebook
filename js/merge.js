/* Three-way merge for the notes tree, so two devices never overwrite each other.
   base = what this device last saw on the server, local = what this device has now, remote = what the server has now.
   Rules: the side that changed a thing wins; new items from both sides are kept; delete beats nothing, edit beats delete.
   Items are matched by their "id". If both sides changed the same value, this device (the latest action) wins. */
(function (root) {
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const idLike = a => Array.isArray(a) && a.every(x => isObj(x) && typeof x.id === 'string');
  const prim = a => Array.isArray(a) && a.every(x => x === null || typeof x !== 'object');

  function mergeById(b, l, r) {
    const bm = new Map((idLike(b) ? b : []).map(x => [x.id, x])), lm = new Map(l.map(x => [x.id, x])), rm = new Map(r.map(x => [x.id, x]));
    const bo = [...bm.keys()], lo = [...lm.keys()], ro = [...rm.keys()];
    const localMoved = !eq(lo.filter(i => bm.has(i)), bo.filter(i => lm.has(i)));
    const remoteMoved = !eq(ro.filter(i => bm.has(i)), bo.filter(i => rm.has(i)));
    const first = localMoved && !remoteMoved ? lo : ro, second = first === lo ? ro : lo;
    const ids = [...first, ...second.filter(i => !first.includes(i))], out = [];
    for (const id of ids) {
      const inL = lm.has(id), inR = rm.has(id), inB = bm.has(id);
      let v;
      if (inL && inR) v = merge3(bm.get(id), lm.get(id), rm.get(id));
      else if (inL) v = inB && eq(bm.get(id), lm.get(id)) ? undefined : lm.get(id);   // removed on the other device
      else v = inB && eq(bm.get(id), rm.get(id)) ? undefined : rm.get(id);            // removed on this device
      if (v !== undefined) out.push(v);
    }
    return out;
  }

  function merge3(b, l, r) {
    if (eq(l, r)) return l;
    if (eq(b, l)) return r;
    if (eq(b, r)) return l;
    if (isObj(l) && isObj(r)) {
      const bb = isObj(b) ? b : {}, out = {};
      for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) {
        const inL = k in l, inR = k in r, inB = k in bb;
        let v;
        if (inL && inR) v = merge3(bb[k], l[k], r[k]);
        else if (inL) v = inB && eq(bb[k], l[k]) ? undefined : l[k];
        else v = inB && eq(bb[k], r[k]) ? undefined : r[k];
        if (v !== undefined) out[k] = v;
      }
      return out;
    }
    if (idLike(l) && idLike(r)) return mergeById(b, l, r);
    if (prim(l) && prim(r)) {   // e.g. the list of revision dates ticked off: keep ticks from both, honour removals
      const B = new Set(Array.isArray(b) ? b : []), L = new Set(l), R = new Set(r), out = [];
      for (const x of [...l, ...r]) if (!out.includes(x) && !(B.has(x) && (!L.has(x) || !R.has(x)))) out.push(x);
      return out;
    }
    return l;
  }
  root.merge3 = merge3;
  if (typeof module !== 'undefined') module.exports = { merge3 };
})(typeof window !== 'undefined' ? window : globalThis);
