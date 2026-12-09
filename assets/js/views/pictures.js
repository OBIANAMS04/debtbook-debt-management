// Pictures drawn from the plan files at runtime: the enforcement matrix, the data flow, the dependency view, the
// owner workflow, the traceability matrix and the entity diagram. Inline SVG and plain tables; no library.
// Every picture takes the joined rows and the plan, so nothing in it is hard-coded.
import { h, link, statePill, pill, sampleTag, table } from '../ui.js';
import { slug } from './common.js';

const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) el.setAttribute(k, String(v));
  for (const kid of kids.flat(Infinity)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  return el;
}

const STATE_CLASS = { verified: 'fill--ok', submitted: 'fill--info', in_progress: 'fill--warn', not_started: 'fill--todo' };
const stateClass = (state) => STATE_CLASS[state] ?? 'fill--unknown';
const clip = (text, n) => (text.length > n ? `${text.slice(0, n - 1)}…` : text);

/** DOM append that flattens arrays and skips null, as h() and s() do. */
const add = (el, ...kids) => { for (const k of kids.flat(Infinity)) if (k !== null && k !== undefined && k !== false) el.append(k); return el; };

/** A labelled box that is a link. Long labels are clipped on screen and given in full as a tooltip. */
function node(x, y, w, hgt, label, to, cls, sub) {
  const a = s('a', { href: link(to), class: 'pic__node' });
  add(a,
    s('title', {}, sub ? `${label}: ${sub}` : label),
    s('rect', { x, y, width: w, height: hgt, rx: 8, class: cls }),
    s('text', { x: x + 10, y: y + (sub ? 18 : hgt / 2 + 5), class: 'pic__label' }, clip(label, Math.floor(w / 7.4))),
    sub ? s('text', { x: x + 10, y: y + 34, class: 'pic__sub' }, clip(sub, Math.floor(w / 6.6))) : null,
  );
  return a;
}

/** A curved arrow from the right edge of one box to the left edge of another. */
function arrow(x1, y1, x2, y2, cls = 'pic__arrow') {
  const mid = (x1 + x2) / 2;
  return s('path', { d: `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`, class: cls, 'marker-end': 'url(#arrowhead)' });
}

function defs() {
  return s('defs', {}, s('marker', { id: 'arrowhead', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'pic__head' })));
}

const wrap = (svg, label) => h('div', { class: 'chart', role: 'group', 'aria-label': label }, sampleTag(), svg);

// ---------- Guardrails: the enforcement matrix ----------

/** One row per guardrail: the stories that fulfil it, who owns them, and whether they are verified. */
export function enforcementMatrix(guardrails, plan, byId, tabId) {
  const reqById = new Map((plan.requirements ?? []).map((r) => [r.id, r]));
  const rows = guardrails.map((g) => {
    const ids = reqById.get(g.id)?.fulfilled_by ?? [];
    const stories = ids.map((id) => byId.get(id)).filter(Boolean);
    const verified = stories.filter((r) => r.state === 'verified').length;
    const kept = stories.length > 0 && verified === stories.length;
    const verdict = !stories.length ? pill('No story enforces it', 'bad') : kept ? pill('Enforced', 'verified') : pill('Promise not yet kept', 'not_started');
    return {
      gap: !kept,
      cells: [
        h('a', { href: link(`${tabId}/guardrail/${g.id}`) }, g.id),
        g.kind === 'hard_rule' ? 'Never, no exceptions' : g.approver ? `Approval by ${g.approver}` : h('span', { class: 'warn-text' }, 'Approval: approver not named yet'),
        stories.length ? stories.map((r, i) => [i ? ', ' : null, h('a', { href: link(`${tabId}/story/${r.id}`) }, r.id)]) : 'None',
        stories.length ? [...new Set(stories.map((r) => r.owner).filter(Boolean))].join(', ') || 'Not named' : '—',
        stories.length ? stories.map((r, i) => [i ? ' ' : null, statePill(r.state)]) : '—',
        verdict,
      ],
    };
  });
  return h(
    'div',
    { class: 'table-wrap' },
    h(
      'table',
      { class: 'matrix' },
      h('caption', {}, 'Enforcement matrix: a row with no story, or no verified story, is highlighted', sampleTag()),
      h('thead', {}, h('tr', {}, ['Guardrail', 'Rule', 'Enforced by', 'Owner', 'Verification', 'Standing'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, rows.map((r) => h('tr', { class: r.gap ? 'is-gap' : '' }, r.cells.map((c) => h('td', {}, c))))),
    ),
  );
}

// ---------- Systems: the data flow ----------

/**
 * Systems on the left, the stories that build each connection in the middle, and their owners on the right.
 * The plan has no agent inputs or outputs yet, so the flow is drawn from what it does hold: which requirements name
 * a system and which stories fulfil them. The caption says so.
 */
export function dataFlow(plan, rows, systemsTo, requirementsNaming) {
  const systems = plan.derived?.systems ?? [];
  if (!systems.length) return null;
  const byId = new Map(rows.map((r) => [r.id, r]));
  const links = [];
  systems.forEach((name) => {
    const ids = new Set(requirementsNaming(plan, name).flatMap((r) => r.fulfilled_by ?? []));
    ids.forEach((id) => byId.has(id) && links.push([name, id]));
  });
  const storyIds = [...new Set(links.map(([, id]) => id))].sort();
  const owners = [...new Set(storyIds.map((id) => byId.get(id).owner).filter(Boolean))];
  const rowH = 46;
  const H = Math.max(systems.length, storyIds.length, owners.length, 1) * rowH + 40;
  const W = 900;
  const col = [20, 290, 660];
  const bw = [190, 320, 220];
  const yOf = (i, n) => 30 + i * ((H - 40) / Math.max(n, 1)) + ((H - 40) / Math.max(n, 1) - 36) / 2;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'pic', role: 'img', 'aria-label': `Data flow: ${links.length} links from ${systems.length} systems to ${storyIds.length} stories` }, defs());
  svg.append(
    s('text', { x: col[0], y: 18, class: 'pic__col' }, 'Systems (where data enters)'),
    s('text', { x: col[1], y: 18, class: 'pic__col' }, 'Stories that build the connection'),
    s('text', { x: col[2], y: 18, class: 'pic__col' }, 'Owner (who acts on it)'),
  );
  const sysY = new Map(systems.map((n, i) => [n, yOf(i, systems.length)]));
  const stY = new Map(storyIds.map((id, i) => [id, yOf(i, storyIds.length)]));
  const owY = new Map(owners.map((o, i) => [o, yOf(i, owners.length)]));
  links.forEach(([name, id]) => svg.append(arrow(col[0] + bw[0], sysY.get(name) + 18, col[1], stY.get(id) + 18)));
  storyIds.forEach((id) => {
    const o = byId.get(id).owner;
    if (o) svg.append(arrow(col[1] + bw[1], stY.get(id) + 18, col[2], owY.get(o) + 18, 'pic__arrow pic__arrow--soft'));
  });
  systems.forEach((n) => svg.append(node(col[0], sysY.get(n), bw[0], 36, n, systemsTo(n), 'box box--system')));
  storyIds.forEach((id) => {
    const r = byId.get(id);
    svg.append(node(col[1], stY.get(id), bw[1], 36, r.title ? `${id} · ${r.title}` : id, `systems/story/${id}`, `box ${stateClass(r.state)}`));
  });
  owners.forEach((o) => svg.append(node(col[2], owY.get(o), bw[2], 36, o, `agents/owner/${slug(o)}`, 'box box--owner')));
  return wrap(svg, 'Data flow diagram');
}

// ---------- Project: dependencies ----------

/** Which story waits on which, from plan.stories[].blocked_by, and the stories that are free to start now. */
export function dependencyView(plan, rows, tabId) {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const edges = (plan.stories ?? []).flatMap((st) => (st.blocked_by ?? []).map((b) => [b, st.id])).filter(([a, b]) => byId.has(a) && byId.has(b));
  const ready = (plan.stories ?? []).filter((st) => byId.get(st.id)?.state !== 'verified' && (st.blocked_by ?? []).every((b) => byId.get(b)?.state === 'verified'));
  // Depth = length of the longest chain of blockers above a story, so each chain reads left to right.
  const depth = new Map();
  const depthOf = (id, seen = new Set()) => {
    if (depth.has(id)) return depth.get(id);
    if (seen.has(id)) return 0;
    seen.add(id);
    const st = (plan.stories ?? []).find((x) => x.id === id);
    const d = Math.max(0, ...(st?.blocked_by ?? []).filter((b) => byId.has(b)).map((b) => depthOf(b, seen) + 1));
    depth.set(id, d);
    return d;
  };
  const involved = [...new Set(edges.flat())];
  involved.forEach((id) => depthOf(id));
  const cols = Math.max(0, ...involved.map((id) => depth.get(id))) + 1;
  const byCol = Array.from({ length: cols }, (_, c) => involved.filter((id) => depth.get(id) === c).sort());
  const rowsMax = Math.max(1, ...byCol.map((c) => c.length));
  const bw = 120, bh = 30, gx = 44, gy = 12;
  const W = cols * (bw + gx) + 20;
  const H = rowsMax * (bh + gy) + 20;
  const pos = new Map();
  byCol.forEach((ids, c) => ids.forEach((id, i) => pos.set(id, [10 + c * (bw + gx), 10 + i * (bh + gy)])));
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'pic pic--deps', role: 'img', 'aria-label': `${edges.length} dependencies between ${involved.length} stories` }, defs());
  edges.forEach(([a, b]) => {
    const [x1, y1] = pos.get(a);
    const [x2, y2] = pos.get(b);
    svg.append(arrow(x1 + bw, y1 + bh / 2, x2, y2 + bh / 2));
  });
  involved.forEach((id) => {
    const [x, y] = pos.get(id);
    const r = byId.get(id);
    svg.append(node(x, y, bw, bh, id, `${tabId}/story/${id}`, `box ${stateClass(r.state)}`, null));
  });
  return h(
    'div',
    {},
    edges.length ? wrap(svg, 'Story dependencies') : h('p', {}, 'No story in the plan is blocked by another.'),
    h('p', { class: 'block__lede' }, h('strong', {}, `Free to start now (${ready.length}): `), ready.length ? ready.map((st, i) => [i ? ', ' : null, h('a', { href: link(`${tabId}/story/${st.id}`) }, st.id)]) : 'none.', ' These are not verified and every story they wait on is verified.'),
  );
}

/** A table whose column headers sort it. Values are compared as given; dates sort as text (YYYY-MM-DD). */
export function sortableTable(headers, rows, caption) {
  // rows: [{ cells: [...nodes], keys: [...sortable values] }]
  let order = rows.slice();
  let sortCol = -1;
  let asc = true;
  const tbody = h('tbody', {});
  const draw = () => tbody.replaceChildren(...order.map((r) => h('tr', {}, r.cells.map((c) => h('td', {}, c)))));
  const ths = headers.map((text, i) => {
    const btn = h('button', { type: 'button', class: 'sort' }, text);
    btn.addEventListener('click', () => {
      asc = sortCol === i ? !asc : true;
      sortCol = i;
      order = rows.slice().sort((a, b) => {
        const x = a.keys[i] ?? '';
        const y = b.keys[i] ?? '';
        return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * (asc ? 1 : -1);
      });
      ths.forEach((th, j) => th.setAttribute('aria-sort', j === i ? (asc ? 'ascending' : 'descending') : 'none'));
      draw();
    });
    return h('th', { scope: 'col', 'aria-sort': 'none' }, btn);
  });
  draw();
  return h('div', { class: 'table-wrap' }, h('table', {}, h('caption', {}, caption, ' (select a column heading to sort)', sampleTag()), h('thead', {}, h('tr', {}, ths)), tbody));
}

// ---------- AI agents: the owner workflow ----------

/**
 * One node per owner, placed in the column of the earliest release it owns work in, with an arrow wherever one
 * owner's story is blocked by another owner's story (the only hand-off the plan records). Labels sit in a numbered
 * key under the diagram so none can overlap.
 */
export function ownerWorkflow(plan, rows) {
  const owners = [...new Set((plan.stories ?? []).map((st) => st.owner_agent).filter(Boolean))];
  if (!owners.length) return null;
  const ownerOf = new Map((plan.stories ?? []).map((st) => [st.id, st.owner_agent]));
  // Column = the order work flows in: an owner sits one column right of every owner it waits on (longest chain of
  // hand-offs), so every arrow runs left to right and no column becomes one tall stack.
  const waitsOn = new Map(owners.map((o) => [o, new Set()]));
  (plan.stories ?? []).forEach((st) => (st.blocked_by ?? []).forEach((b) => {
    const from = ownerOf.get(b);
    if (from && st.owner_agent && from !== st.owner_agent) waitsOn.get(st.owner_agent)?.add(from);
  }));
  const level = new Map();
  const levelOf = (o, seen = new Set()) => {
    if (level.has(o)) return level.get(o);
    if (seen.has(o)) return 0; // a cycle: break it rather than loop
    seen.add(o);
    const l = Math.max(0, ...[...waitsOn.get(o)].map((p) => levelOf(p, seen) + 1));
    level.set(o, l);
    return l;
  };
  owners.forEach((o) => levelOf(o));
  const usedCols = [...new Set(owners.map((o) => level.get(o)))].sort((a, b) => a - b);
  const cols = usedCols.map((c) => owners.filter((o) => level.get(o) === c));
  const pairs = new Map();
  (plan.stories ?? []).forEach((st) =>
    (st.blocked_by ?? []).forEach((b) => {
      const from = ownerOf.get(b);
      const to = st.owner_agent;
      if (!from || !to || from === to) return;
      const key = `${from}→${to}`;
      if (!pairs.has(key)) pairs.set(key, { from, to, via: [] });
      pairs.get(key).via.push(`${b} → ${st.id}`);
    }),
  );
  const bw = 150, bh = 62, gy = 18, gx = 44;
  const rowsMax = Math.max(...cols.map((c) => c.length));
  const lane = 40; // a lane above the nodes for arrows that skip a column
  const W = cols.length * bw + (cols.length - 1) * gx + 40;
  const H = lane + rowsMax * (bh + gy) + 40;
  const pos = new Map();
  cols.forEach((list, c) => list.forEach((o, i) => pos.set(o, [20 + c * (bw + gx), lane + 32 + i * (bh + gy)])));
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'pic pic--flow', role: 'img', 'aria-label': `Owner workflow: ${owners.length} owners, ${pairs.size} hand-offs` }, defs());
  cols.forEach((list, c) => svg.append(s('text', { x: 20 + c * (bw + gx), y: lane + 20, class: 'pic__col' }, c === 0 ? 'Starts first' : `Step ${c + 1}`)));
  const keyed = [...pairs.values()];
  const inbound = new Map();
  keyed.forEach((p) => inbound.set(p.to, [...(inbound.get(p.to) ?? []), p]));
  keyed.forEach((p, i) => {
    const [x1, y1] = pos.get(p.from);
    const [x2, y2] = pos.get(p.to);
    const ins = inbound.get(p.to);
    const k = ins.indexOf(p);
    // Spread the arrows arriving at one node down its left edge so no two share a point or a label.
    const ty = y2 + ((k + 1) * bh) / (ins.length + 1);
    const skips = x2 - x1 > bw + gx + 1;
    const sx = x1 + bw;
    const sy = y1 + bh / 2;
    const path = skips
      ? s('path', { d: `M${sx},${sy} C${sx + gx / 2},${sy} ${sx + gx / 2},${12 + i * 3} ${sx + gx},${12 + i * 3} L${x2 - gx},${12 + i * 3} C${x2 - gx / 2},${12 + i * 3} ${x2 - gx / 2},${ty} ${x2},${ty}`, class: 'pic__arrow', 'marker-end': 'url(#arrowhead)' })
      : arrow(sx, sy, x2, ty);
    svg.append(path);
    const lx = x2 - 14;
    const ly = ty - 10;
    svg.append(s('circle', { cx: lx, cy: ly, r: 8, class: 'pic__badge' }), s('text', { x: lx, y: ly + 4, 'text-anchor': 'middle', class: 'pic__badge-text' }, String(i + 1)));
  });
  owners.forEach((o) => {
    const [x, y] = pos.get(o);
    const n = rows.filter((r) => r.owner === o).length;
    // The name wraps onto two lines rather than being cut, so every label reads whole.
    const words = o.split(' ');
    const lines = o.length > 13 && words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [o];
    const a = s('a', { href: link(`agents/owner/${slug(o)}`), class: 'pic__node' });
    add(a,
      s('title', {}, `${o}: ${n} stor${n === 1 ? 'y' : 'ies'}, human owner`),
      s('rect', { x, y, width: bw, height: bh, rx: 8, class: 'box box--owner' }),
      lines.map((line, i) => s('text', { x: x + 9, y: y + 20 + i * 17, class: 'pic__label' }, line)),
      s('text', { x: x + 9, y: y + bh - 8, class: 'pic__sub' }, `${n} stor${n === 1 ? 'y' : 'ies'} · human`),
    );
    svg.append(a);
  });
  return h(
    'div',
    {},
    h('div', { class: 'pic-wide' }, wrap(svg, 'Owner workflow')),
    h(
      'ol',
      { class: 'pic-stack' },
      cols.flat().map((o) => h('li', {}, h('a', { href: link(`agents/owner/${slug(o)}`) }, o), keyed.filter((p) => p.from === o).length ? ` hands to: ${keyed.filter((p) => p.from === o).map((p) => `${p.to} (${p.via.join('; ')})`).join(', ')}` : ' hands nothing on.')),
    ),
    keyed.length ? h('ol', { class: 'pic-key' }, keyed.map((p) => h('li', {}, `${p.from} → ${p.to}: ${p.via.join('; ')} (the second story waits on the first)`))) : h('p', {}, 'No hand-offs are recorded in the plan.'),
  );
}

// ---------- Knowledge base: the traceability matrix ----------

/** Requirements down the side, stories across the top, a filled cell where a story fulfils a requirement. */
export function traceMatrix(plan, rows, tabId) {
  const reqs = plan.requirements ?? [];
  const storyIds = (plan.stories ?? []).map((st) => st.id);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const kinds = [...new Set(reqs.map((r) => r.kind))];
  const priorities = [...new Set(reqs.map((r) => r.priority))];
  const kindSel = h('select', { 'aria-label': 'Filter by kind' }, h('option', { value: '' }, 'Every kind'), kinds.map((k) => h('option', { value: k }, k)));
  const prioSel = h('select', { 'aria-label': 'Filter by priority' }, h('option', { value: '' }, 'Every priority'), priorities.map((p) => h('option', { value: p }, p)));
  const text = h('input', { type: 'search', placeholder: 'Filter by text', 'aria-label': 'Filter requirements by text' });
  const status = (r) => {
    const ids = r.fulfilled_by ?? [];
    if (r.kind === 'CONSTRAINT') return ids.length ? pill('Built with, not built · used by these stories', 'info') : pill('Built with, not built', 'info');
    if (!ids.length) return pill(r.priority === 'must' ? 'Gap: no story covers it' : 'No story yet', 'bad');
    return ids.every((id) => byId.get(id)?.state === 'verified') ? pill('Built', 'verified') : pill('Not verified yet', 'unknown');
  };
  const trs = reqs.map((r) => {
    const tr = h(
      'tr',
      { 'data-kind': r.kind, 'data-priority': r.priority, 'data-text': `${r.id} ${r.statement} ${r.cluster}`.toLowerCase(), class: !(r.fulfilled_by ?? []).length && r.kind !== 'CONSTRAINT' ? 'is-gap' : '' },
      h('th', { scope: 'row' }, h('a', { href: link(`${tabId}/req/${r.id}`), title: r.statement }, r.id), h('span', { class: 'tm__kind' }, ` ${r.kind}`)),
      storyIds.map((sid) => {
        const hit = (r.fulfilled_by ?? []).includes(sid);
        const st = byId.get(sid);
        return h('td', { class: hit ? `tm__cell ${stateClass(st?.state)}` : 'tm__cell' }, hit ? h('a', { href: link(`${tabId}/story/${sid}`), title: `${sid} ${r.kind === 'CONSTRAINT' ? 'uses' : 'fulfils'} ${r.id}` }, '●') : '');
      }),
      h('td', {}, status(r)),
    );
    return tr;
  });
  const apply = () => {
    const q = text.value.trim().toLowerCase();
    trs.forEach((tr) => {
      const show = (!kindSel.value || tr.dataset.kind === kindSel.value) && (!prioSel.value || tr.dataset.priority === prioSel.value) && (!q || tr.dataset.text.includes(q));
      tr.hidden = !show;
    });
  };
  [kindSel, prioSel].forEach((el) => el.addEventListener('change', apply));
  text.addEventListener('input', apply);
  return h(
    'div',
    {},
    h('div', { class: 'filters' }, kindSel, prioSel, text),
    h(
      'div',
      { class: 'table-wrap' },
      h(
        'table',
        { class: 'tm' },
        h('caption', {}, 'Traceability matrix: a dot where a story fulfils a requirement, coloured by the story’s verification state', sampleTag()),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Requirement'), storyIds.map((sid) => h('th', { scope: 'col', class: 'tm__story' }, h('a', { href: link(`${tabId}/story/${sid}`) }, sid.replace('STORY-', '')))), h('th', { scope: 'col' }, 'Status'))),
        h('tbody', {}, trs),
      ),
    ),
    h('p', { class: 'legend' }, h('span', {}, h('i', { class: 'key fill--ok' }), 'Verified'), h('span', {}, h('i', { class: 'key fill--warn' }), 'In progress'), h('span', {}, h('i', { class: 'key fill--todo' }), 'Not started'), h('span', {}, h('i', { class: 'key fill--unknown' }), 'Not checked yet')),
  );
}

// ---------- Data model: the entity diagram ----------

/** A box per entity with its first fields, lines for relationships labelled with their kind. */
export function entityDiagram(dm, tabId) {
  const ents = dm.entities ?? [];
  if (!ents.length) return null;
  const perRow = 4;
  const bw = 200, fieldH = 15, gx = 40, gy = 50;
  const shown = (e) => e.fields.slice(0, 5);
  const bh = (e) => 30 + shown(e).length * fieldH + (e.fields.length > 5 ? fieldH : 0) + 6;
  const rowsN = Math.ceil(ents.length / perRow);
  const rowH = Array.from({ length: rowsN }, (_, r) => Math.max(...ents.slice(r * perRow, r * perRow + perRow).map(bh)));
  const pos = new Map();
  ents.forEach((e, i) => {
    const r = Math.floor(i / perRow);
    const c = i % perRow;
    const y = 20 + rowH.slice(0, r).reduce((a, b) => a + b + gy, 0);
    pos.set(e.name, [20 + c * (bw + gx), y, bh(e)]);
  });
  const W = perRow * (bw + gx) + 10;
  const H = 20 + rowH.reduce((a, b) => a + b + gy, 0);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'pic pic--erd', role: 'img', 'aria-label': `Entity diagram: ${ents.length} entities` }, defs());
  ents.forEach((e) =>
    (e.relations ?? []).forEach(([via, to, kind]) => {
      if (!pos.has(to)) return;
      const [x1, y1, h1] = pos.get(e.name);
      const [x2, y2, h2] = pos.get(to);
      const a = [x1 + bw / 2, y1 + h1 / 2];
      const b = [x2 + bw / 2, y2 + h2 / 2];
      svg.append(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'pic__rel' }, s('title', {}, `${e.name}.${via} → ${to} (${kind})`)));
    }),
  );
  ents.forEach((e) => {
    const [x, y, hh] = pos.get(e.name);
    const g = s('a', { href: link(`${tabId}/entity/${slug(e.name)}`), class: 'pic__node' });
    add(g,
      s('title', {}, `${e.name}: ${e.purpose}`),
      s('rect', { x, y, width: bw, height: hh, rx: 6, class: 'box box--entity' }),
      s('rect', { x, y, width: bw, height: 24, rx: 6, class: 'box__head' }),
      s('text', { x: x + 8, y: y + 17, class: 'pic__label pic__label--head' }, clip(e.name, 26)),
      shown(e).map(([n, t], i) => s('text', { x: x + 8, y: y + 40 + i * fieldH, class: 'pic__field' }, clip(`${n}: ${t}`, 30))),
      e.fields.length > 5 ? s('text', { x: x + 8, y: y + 40 + 5 * fieldH, class: 'pic__sub' }, `+ ${e.fields.length - 5} more fields`) : null,
    );
    svg.append(g);
  });
  return wrap(svg, 'Entity relationship diagram');
}

export { table };
