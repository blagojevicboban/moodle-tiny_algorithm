// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Two algorithms side by side on the same input: steps, decisions, writes to arrays and the output, and the output
 * of both after the same number of steps.
 *
 * @module tiny_algorithm/compare-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {RANDOM_SEED, execute} from './interpreter';
import {MAX_STEPS, normalize, parseInputs} from './tests';
import {findBlock} from './model';
import {el, openDialog} from './dialog';
import {errorText, t} from './strings';

/** Most step snapshots kept for the live side-by-side race animation. */
const MAX_RACE_FRAMES = 600;

/**
 * Pick the first one-dimensional numeric array from an interpreter step for the race bar chart.
 *
 * @param {Array} arrays arrays reported by execute(..., {track: true})
 * @returns {?{name: string, values: number[]}}
 */
const firstNumericArray = (arrays) => {
    if (!Array.isArray(arrays)) {
        return null;
    }
    const found = arrays.find((a) => a.dims === 1 && Array.isArray(a.value) && a.value.length > 0 &&
        a.value.every((x) => typeof x === 'number' && Number.isFinite(x)));
    return found ? {name: found.name, values: found.value.slice(0, 40)} : null;
};

/**
 * Indices whose values changed between two array snapshots.
 *
 * @param {?{values: number[]}} prev
 * @param {?{values: number[]}} cur
 * @returns {number[]}
 */
const changedIndices = (prev, cur) => {
    if (!cur || !prev || prev.values.length !== cur.values.length) {
        return [];
    }
    const diff = [];
    for (let i = 0; i < cur.values.length; i++) {
        if (prev.values[i] !== cur.values[i]) {
            diff.push(i);
        }
    }
    return diff;
};

/**
 * Run an algorithm and count what it does, keeping per-step snapshots for the side-by-side race.
 *
 * @param {Object} program the algorithm
 * @param {string} inputs input values, one per line
 * @returns {Object} steps, decisions, writes, swaps, output, error, outAt, frames
 */
export const measureRun = (program, inputs) => {
    const queue = parseInputs(inputs);
    const kinds = new Map();
    const isArrayWrite = (id) => {
        if (!kinds.has(id)) {
            const found = findBlock(program, id);
            kinds.set(id, Boolean(found && found.block.type === 'assign' && String(found.block.target).includes('[')));
        }
        return kinds.get(id);
    };
    const run = {
        steps: 0, decisions: 0, writes: 0, swaps: 0, output: '', error: null, outAt: [0],
        frames: [],
    };
    let prevArr = null;
    const pushFrame = (step, ev) => {
        if (ev.counts) {
            run.swaps = ev.counts.swaps || 0;
        }
        const arr = firstNumericArray(ev.arrays);
        if (run.frames.length <= MAX_RACE_FRAMES) {
            run.frames.push({
                step, decisions: run.decisions, writes: run.writes, swaps: run.swaps,
                array: arr, changed: changedIndices(prevArr, arr),
            });
        }
        prevArr = arr;
    };
    try {
        const gen = execute(program, {maxSteps: MAX_STEPS, seed: RANDOM_SEED, track: true});
        let res = gen.next();
        while (!res.done) {
            const ev = res.value;
            if (ev.event === 'step') {
                pushFrame(run.steps, ev);
                run.steps++;
                run.outAt.push(run.output.length);
                run.writes += isArrayWrite(ev.id) ? 1 : 0;
            } else if (ev.event === 'branch') {
                run.decisions++;
            } else if (ev.event === 'output') {
                run.output += ev.text;
                run.outAt[run.steps] = run.output.length;
            } else if (ev.event === 'done') {
                pushFrame(run.steps, ev);
            }
            if (ev.event === 'input') {
                if (!queue.length) {
                    throw new Error('input');
                }
                res = gen.next(queue.shift());
            } else {
                res = gen.next();
            }
        }
    } catch (err) {
        run.error = errorText(err);
    }
    return run;
};

/**
 * The race snapshot of a run at a given step.
 *
 * @param {Object} run a run of measureRun
 * @param {number} step steps done
 * @returns {{step: number, decisions: number, writes: number, swaps: number, array: ?Object, changed: number[]}}
 */
export const frameAt = (run, step) => {
    const frames = run.frames || [];
    if (!frames.length) {
        return {step: 0, decisions: 0, writes: 0, swaps: 0, array: null, changed: []};
    }
    return frames[Math.min(Math.max(0, step), frames.length - 1)];
};

/**
 * Compare two algorithms on the same input.
 *
 * @param {Object} a first algorithm
 * @param {Object} b second algorithm
 * @param {string} inputs input values, one per line
 * @returns {{a: Object, b: Object, same: boolean}} the two runs and whether the outputs are the same
 */
export const compareRuns = (a, b, inputs) => {
    const first = measureRun(a, inputs);
    const second = measureRun(b, inputs);
    return {a: first, b: second, same: !first.error && !second.error && normalize(first.output) === normalize(second.output)};
};

/**
 * The output after a number of steps.
 *
 * @param {Object} run a run of measureRun
 * @param {number} step steps done
 * @returns {string}
 */
export const outputAt = (run, step) => run.output.slice(0, run.outAt[Math.min(step, run.outAt.length - 1)] || 0);

/**
 * One row of the table of numbers with a bar for each algorithm, as long as its share of the larger number.
 *
 * @param {string} label name of the number
 * @param {number} x number of the first algorithm
 * @param {number} y number of the second algorithm
 * @returns {HTMLElement}
 */
const row = (label, x, y) => {
    const most = Math.max(x, y, 1);
    const bar = (v, k) => el('td', {}, el('div', {'class': `tiny_algorithm-cmp-bar tiny_algorithm-cmp-bar-${k}`,
        style: `width: ${Math.round((v / most) * 100)}%`}), el('span', {}, String(v)));
    return el('tr', {}, el('th', {scope: 'row'}, label), bar(x, 'a'), bar(y, 'b'));
};

/**
 * Render one algorithm's array bar chart for the current race step.
 *
 * @param {HTMLElement} host
 * @param {?{name: string, values: number[]}} arr
 * @param {number[]} changed
 * @param {string} side 'a' or 'b'
 */
const drawRaceBars = (host, arr, changed, side) => {
    if (!arr || !arr.values.length) {
        host.hidden = true;
        host.replaceChildren();
        return;
    }
    host.hidden = false;
    const lo = Math.min(0, ...arr.values);
    const hi = Math.max(0, ...arr.values);
    const span = hi - lo || 1;
    const hit = new Set(changed || []);
    const bars = arr.values.map((v, i) => {
        const h = Math.max(8, Math.round((Math.abs(v) / span) * 100));
        const cls = `tiny_algorithm-cmp-racebar tiny_algorithm-cmp-bar-${side}` +
            (hit.has(i) ? ' tiny_algorithm-cmp-racebar-hit' : '');
        return el('div', {'class': 'tiny_algorithm-cmp-racecol', title: `${arr.name}[${i}] = ${v}`},
            el('div', {'class': cls, style: `height: ${h}%`}),
            arr.values.length <= 16 ? el('span', {'class': 'tiny_algorithm-cmp-raceval'}, String(v)) : '');
    });
    host.replaceChildren(el('div', {'class': 'tiny_algorithm-cmp-racename'}, `${arr.name}[${arr.values.length}]`),
        el('div', {'class': 'tiny_algorithm-cmp-racebars'}, ...bars));
};

/**
 * Open the dialog that compares the algorithm with another one (side-by-side race).
 *
 * @param {HTMLElement} host widget root
 * @param {Object} program the algorithm
 * @param {Object} [opts]
 * @param {Array} [opts.others] algorithms to compare with: [{label, build: () => program}]
 */
export const openCompare = (host, program, {others = []} = {}) => {
    const select = el('select', {'class': 'custom-select custom-select-sm', id: 'tiny_algorithm-cmp-other'},
        others.map((o, i) => el('option', {value: String(i)}, o.label)));
    const inputs = el('textarea', {'class': 'form-control form-control-sm', id: 'tiny_algorithm-cmp-inputs', rows: '3'});
    const result = el('div', {'class': 'tiny_algorithm-cmp-result', 'aria-live': 'polite'});
    const field = (id, label, input) => el('div', {'class': 'tiny_algorithm-cx-field'}, el('label', {'for': id}, label), input);
    let timer = null;
    const stopTimer = () => {
        if (timer) {
            clearInterval(timer);
            timer = null;
        }
    };
    const show = (label, out) => {
        stopTimer();
        const maxSteps = Math.max(out.a.steps, out.b.steps);
        const slider = el('input', {type: 'range', min: '0', max: String(maxSteps), value: '0',
            'aria-label': t('cmpstep')});
        const left = el('pre', {'class': 'tiny_algorithm-cmp-out'});
        const right = el('pre', {'class': 'tiny_algorithm-cmp-out'});
        const leftBars = el('div', {'class': 'tiny_algorithm-cmp-racebox', hidden: true});
        const rightBars = el('div', {'class': 'tiny_algorithm-cmp-racebox', hidden: true});
        const leftMeta = el('div', {'class': 'tiny_algorithm-cmp-racemeta'});
        const rightMeta = el('div', {'class': 'tiny_algorithm-cmp-racemeta'});
        const label2 = el('span', {});
        const playBtn = el('button', {type: 'button', 'class': 'btn btn-outline-primary btn-sm'}, t('cmpplay'));
        const speedSel = el('select', {'class': 'custom-select custom-select-sm tiny_algorithm-cmp-speed',
            'aria-label': t('cmpspeed')},
            [1, 2, 5, 10].map((v) => el('option', {value: String(v)}, `${v}×`)));
        const metaText = (run, f, k) => {
            const done = k >= run.steps ? ` · ${t('cmpdone', {n: String(run.steps)})}` : '';
            return `${t('cmpsteps')}: ${Math.min(k, run.steps)} · ${t('cmpdecisions')}: ${f.decisions} · ` +
                `${t('cmpswaps')}: ${f.swaps}${done}`;
        };
        const sync = () => {
            const k = Number(slider.value);
            label2.textContent = t('cmpstepof', {n: String(k), max: slider.max});
            left.textContent = outputAt(out.a, k);
            right.textContent = outputAt(out.b, k);
            const fa = frameAt(out.a, k);
            const fb = frameAt(out.b, k);
            leftMeta.textContent = metaText(out.a, fa, k);
            rightMeta.textContent = metaText(out.b, fb, k);
            drawRaceBars(leftBars, fa.array, fa.changed, 'a');
            drawRaceBars(rightBars, fb.array, fb.changed, 'b');
        };
        const pause = () => {
            stopTimer();
            playBtn.textContent = t('cmpplay');
        };
        const tick = () => {
            if (!result.isConnected) {
                stopTimer();
                return;
            }
            const next = Math.min(maxSteps, Number(slider.value) + Number(speedSel.value));
            slider.value = String(next);
            sync();
            if (next >= maxSteps) {
                pause();
            }
        };
        playBtn.addEventListener('click', () => {
            if (timer) {
                pause();
                return;
            }
            if (Number(slider.value) >= maxSteps) {
                slider.value = '0';
                sync();
            }
            playBtn.textContent = t('cmppause');
            timer = setInterval(tick, 180);
        });
        const stepBtn = el('button', {type: 'button', 'class': 'btn btn-outline-secondary btn-sm', onclick: () => {
            pause();
            slider.value = String(Math.min(maxSteps, Number(slider.value) + 1));
            sync();
        }}, t('cmpnext'));
        const resetBtn = el('button', {type: 'button', 'class': 'btn btn-outline-secondary btn-sm', onclick: () => {
            pause();
            slider.value = '0';
            sync();
        }}, t('cmpreset'));
        slider.addEventListener('input', () => {
            pause();
            sync();
        });
        sync();
        const mark = (run) => (run.error ? t('cmperror', {error: run.error}) : '');
        result.replaceChildren(
            el('p', {'class': 'tiny_algorithm-cmp-verdict'}, t(out.same ? 'cmpsame' : 'cmpdiff')),
            el('table', {'class': 'table table-sm tiny_algorithm-cmp-table'},
                el('thead', {}, el('tr', {}, el('th', {}, ''), el('th', {}, t('cmpthis')), el('th', {}, label))),
                el('tbody', {}, row(t('cmpsteps'), out.a.steps, out.b.steps),
                    row(t('cmpdecisions'), out.a.decisions, out.b.decisions),
                    row(t('cmpwrites'), out.a.writes, out.b.writes),
                    row(t('cmpswaps'), out.a.swaps, out.b.swaps))),
            el('p', {}, mark(out.a), ' ', mark(out.b)),
            el('div', {'class': 'tiny_algorithm-cmp-lock'},
                playBtn, stepBtn, resetBtn, speedSel,
                el('label', {}, t('cmplockstep'), ' ', slider), label2),
            el('div', {'class': 'tiny_algorithm-cmp-cols'},
                el('div', {}, el('strong', {}, t('cmpthis')), leftMeta, leftBars, left),
                el('div', {}, el('strong', {}, label), rightMeta, rightBars, right)));
    };
    const go = el('button', {type: 'button', 'class': 'btn btn-primary btn-sm', onclick: () => {
        const o = others[Number(select.value)];
        if (o) {
            show(o.label, compareRuns(program, o.build(), inputs.value));
        }
    }}, t('cmprun'));
    const body = el('div', {'class': 'tiny_algorithm-cmp'}, el('p', {}, t('cmpintro')),
        el('div', {'class': 'tiny_algorithm-cx-form'}, field('tiny_algorithm-cmp-other', t('cmpother'), select),
            field('tiny_algorithm-cmp-inputs', t('cmpinputs'), inputs), go), result);
    openDialog(host, t('cmptitle'), body);
};
