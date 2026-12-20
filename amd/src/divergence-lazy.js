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
 * Where a run first goes wrong: the block that wrote the first line of output that differs from the expected output
 * (or that wrote a line when none was expected), with the variables just before that block. When the run ends with
 * fewer lines than expected, the block that ran last is reported.
 *
 * @module tiny_algorithm/divergence-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {RANDOM_SEED, execute} from './interpreter';
import {MAX_STEPS, normalize, parseInputs, sameLine} from './tests';

/**
 * Run the algorithm and remember, for every piece of output, the block that wrote it and the variables before it.
 *
 * @param {Object} program the algorithm
 * @param {string} inputs the input values of the test
 * @returns {?{text: string, writes: Array<{end: number, id: string, vars: Array}>, last: ?Object}} null when the run fails
 */
const record = (program, inputs) => {
    const queue = parseInputs(inputs);
    const writes = [];
    let text = '';
    let last = null;
    try {
        const gen = execute(program, {maxSteps: MAX_STEPS, seed: RANDOM_SEED});
        let res = gen.next();
        while (!res.done) {
            const ev = res.value;
            if (ev.event === 'step') {
                last = {id: ev.id, vars: ev.vars};
            } else if (ev.event === 'output') {
                text += ev.text;
                writes.push({end: text.length, id: last.id, vars: last.vars});
            }
            if (ev.event === 'input') {
                if (!queue.length) {
                    return null;
                }
                res = gen.next(queue.shift());
            } else {
                res = gen.next();
            }
        }
    } catch (err) {
        return null;
    }
    return {text, writes, last};
};

/**
 * The write that finished a line of the raw output.
 *
 * @param {string} text the output
 * @param {Array} writes what record found
 * @param {number} index number of the line
 * @returns {?{id: string, vars: Array}}
 */
const writerOf = (text, writes, index) => {
    let end = -1;
    for (let k = 0; k <= index; k++) {
        const next = text.indexOf('\n', end + 1);
        end = next < 0 ? text.length : next;
    }
    return writes.find((w) => w.end > end) || writes[writes.length - 1] || null;
};

/**
 * Explain the first wrong line of a failed test.
 *
 * @param {Object} program the student's algorithm
 * @param {{inputs: string, expected: string}} test the test (a call test is not explained)
 * @param {object} [check] comparison options of the question (only ignorecase, ignorespaces and tolerance count)
 * @returns {?{kind: string, line: number, id: string, expected: string, got: string, vars: Array}} kind is
 *     'wrong' (a line differs), 'extra' (a line where none was expected) or 'missing' (the run ended too early);
 *     null when the run is right, stops with an error, or cannot be explained
 */
export const explainFailure = (program, test, check = {}) => {
    if (!test || (test.call && String(test.call).trim()) || check.afterinput || check.numbers) {
        return null;
    }
    const run = record(program, test.inputs);
    if (!run || !run.last) {
        return null;
    }
    const want = normalize(test.expected).split('\n');
    const got = normalize(run.text).split('\n');
    for (let i = 0; i < Math.max(want.length, got.length); i++) {
        if (got[i] === undefined) {
            return {kind: 'missing', line: i, id: run.last.id, expected: want[i], got: '', vars: run.last.vars};
        }
        if (want[i] === undefined || !sameLine(want[i], got[i], check)) {
            const w = writerOf(run.text, run.writes, i) || run.last;
            return {kind: want[i] === undefined ? 'extra' : 'wrong', line: i, id: w.id,
                expected: want[i] ?? '', got: got[i], vars: w.vars};
        }
    }
    return null;
};

/**
 * The variables as one line of text for the explanation: name = value, arrays as their length, at most six.
 *
 * @param {Array<{name: string, value: *}>} vars the variables before the block
 * @returns {string}
 */
export const varsText = (vars) => (vars || []).filter((v) => v.value !== undefined).slice(0, 6).map((v) => {
    if (Array.isArray(v.value)) {
        return `${v.name} = [${v.value.length}]`;
    }
    return `${v.name} = ${typeof v.value === 'string' ? `"${v.value}"` : String(v.value)}`;
}).join(', ');
