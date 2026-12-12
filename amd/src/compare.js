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
 * @module tiny_algorithm/compare
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {RANDOM_SEED, execute} from './interpreter';
import {MAX_STEPS, normalize, parseInputs} from './tests';
import {findBlock} from './model';
import {el, openDialog} from './dialog';
import {errorText, t} from './strings';

/**
 * Run an algorithm and count what it does.
 *
 * @param {Object} program the algorithm
 * @param {string} inputs input values, one per line
 * @returns {{steps: number, decisions: number, writes: number, output: string, error: ?string, outAt: number[]}} outAt[k] is
 *     the length of the output after k steps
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
    const run = {steps: 0, decisions: 0, writes: 0, output: '', error: null, outAt: [0]};
    try {
        const gen = execute(program, {maxSteps: MAX_STEPS, seed: RANDOM_SEED});
        let res = gen.next();
        while (!res.done) {
            const ev = res.value;
            if (ev.event === 'step') {
                run.steps++;
                run.outAt.push(run.output.length);
                run.writes += isArrayWrite(ev.id) ? 1 : 0;
            } else if (ev.event === 'branch') {
                run.decisions++;
            } else if (ev.event === 'output') {
                run.output += ev.text;
                run.outAt[run.steps] = run.output.length;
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
 * Open the dialog that compares the algorithm with another one.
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
    const show = (label, out) => {
        const slider = el('input', {type: 'range', min: '0', max: String(Math.max(out.a.steps, out.b.steps)), value: '0',
            'aria-label': t('cmpstep')});
        const left = el('pre', {'class': 'tiny_algorithm-cmp-out'});
        const right = el('pre', {'class': 'tiny_algorithm-cmp-out'});
        const label2 = el('span', {});
        const sync = () => {
            const k = Number(slider.value);
            label2.textContent = t('cmpstepof', {n: String(k), max: slider.max});
            left.textContent = outputAt(out.a, k);
            right.textContent = outputAt(out.b, k);
        };
        slider.addEventListener('input', sync);
        sync();
        const mark = (run) => (run.error ? t('cmperror', {error: run.error}) : '');
        result.replaceChildren(
            el('p', {'class': 'tiny_algorithm-cmp-verdict'}, t(out.same ? 'cmpsame' : 'cmpdiff')),
            el('table', {'class': 'table table-sm tiny_algorithm-cmp-table'},
                el('thead', {}, el('tr', {}, el('th', {}, ''), el('th', {}, t('cmpthis')), el('th', {}, label))),
                el('tbody', {}, row(t('cmpsteps'), out.a.steps, out.b.steps),
                    row(t('cmpdecisions'), out.a.decisions, out.b.decisions),
                    row(t('cmpwrites'), out.a.writes, out.b.writes))),
            el('p', {}, mark(out.a), ' ', mark(out.b)),
            el('div', {'class': 'tiny_algorithm-cmp-lock'}, el('label', {}, t('cmplockstep'), ' ', slider), label2),
            el('div', {'class': 'tiny_algorithm-cmp-cols'},
                el('div', {}, el('strong', {}, t('cmpthis')), left), el('div', {}, el('strong', {}, label), right)));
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
