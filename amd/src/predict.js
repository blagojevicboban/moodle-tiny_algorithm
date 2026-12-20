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
 * Prediction questions: which blocks the teacher can ask about, and the value a variable has before a block runs.
 *
 * @module tiny_algorithm/predict
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {RANDOM_SEED, execute} from './interpreter';
import {MAX_STEPS, parseInputs} from './tests';
import {labelOf} from './layout-lazy';

/** Most blocks listed for the teacher to choose from. */
export const MAX_LISTED = 300;

/**
 * Every block of the algorithm in reading order with its label, for the list the teacher chooses from.
 *
 * @param {Object} program algorithm
 * @returns {Array<{id: string, label: string, depth: number, fn: string}>}
 */
export const listBlocks = (program) => {
    const out = [];
    const visit = (list, depth, fn) => (list || []).forEach((b) => {
        if (out.length < MAX_LISTED) {
            out.push({id: b.id, label: labelOf(b), depth, fn});
        }
        ['then', 'else', 'body'].forEach((k) => visit(b[k], depth + 1, fn));
        (b.cases || []).forEach((c) => visit(c.body, depth + 1, fn));
    });
    (program.functions || []).forEach((f) => visit(f.body, 0, f.name));
    return out;
};

/**
 * One variable of a step as text (arrays as [1, 2, 3]).
 *
 * @param {Array<{name: string, value: *}>} vars variables of the step
 * @param {string} name name of the variable
 * @returns {?string}
 */
const readVar = (vars, name) => {
    const show = (v) => (Array.isArray(v) ? `[${v.map(show).join(', ')}]` : String(v));
    const v = vars.find((x) => String(x.name).toLowerCase() === name);
    return v && v.value !== undefined ? show(v.value) : null;
};

/**
 * The value of a variable just before a block runs, as the watch shows it.
 *
 * @param {Object} program algorithm
 * @param {string} inputs input values, one per line
 * @param {string} id id of the block
 * @param {string} name name of the variable
 * @param {number} [nth] the time the block runs, 0 for the last time
 * @returns {{value: ?string, error: ?string}}
 */
export const valueBefore = (program, inputs, id, name, nth = 1) => {
    const queue = parseInputs(inputs);
    let hits = 0;
    let value = null;
    try {
        const gen = execute(program, {maxSteps: MAX_STEPS, seed: RANDOM_SEED});
        let res = gen.next();
        while (!res.done) {
            const ev = res.value;
            if (ev.event === 'step' && ev.id === id && (nth === 0 || ++hits === nth)) {
                value = readVar(ev.vars, String(name).toLowerCase());
                if (nth > 0) {
                    return {value, error: null};
                }
            }
            if (ev.event === 'input') {
                if (!queue.length) {
                    return {value, error: 'input'};
                }
                res = gen.next(queue.shift());
            } else {
                res = gen.next();
            }
        }
    } catch (err) {
        return {value, error: String(err && err.message)};
    }
    return {value, error: null};
};
