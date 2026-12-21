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
 * Parsons and fill-the-gaps exercises on a page: the marks on the image and the starting algorithm, made from the
 * solution with a seed. The same generator and order as qtype_algorithm\local\parsons and \local\gaps.
 *
 * @module     tiny_algorithm/exercise-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
// The classes of the image: they survive Moodle's HTML cleaning.
const PARSONS = 'algorithm-parsons';
const GAPS = 'algorithm-gaps-';
const ORDERCHECK = 'algorithm-ordercheck';

export const MAX_GAPS = 10;
export const MAX_DISTRACTORS = 5;
// The attribute of the image with what the teacher chose: the wrong blocks and the fields that are emptied.
export const exerciseAttribute = 'data-algorithm-exercise';

// Keys of a block that hold other blocks.
const CHILDREN = ['then', 'else', 'body', 'default'];
// Fields that can be emptied, for each kind of block.
const FIELDS = {
    assign: ['expr'], 'if': ['cond'], 'switch': ['expr'], 'while': ['cond'], dowhile: ['cond'], 'for': ['start', 'end'],
    output: ['expr'], 'return': ['expr'], call: ['expr'], write: ['expr'], forward: ['distance'], turn: ['angle'],
};

const clone = (value) => JSON.parse(JSON.stringify(value));

/**
 * The exercise of an image.
 *
 * @param {Iterable<string>} classes classes of the image
 * @returns {?{kind: string, gaps: number, check: boolean}} null for no exercise
 */
export const exerciseOf = (classes) => {
    const list = [...classes];
    if (list.includes(PARSONS)) {
        return {kind: 'parsons', gaps: 0, check: list.includes(ORDERCHECK)};
    }
    const found = list.map((name) => (name.startsWith(GAPS) ? Number(name.slice(GAPS.length)) : 0)).find((n) => n > 0);
    return found ? {kind: 'gaps', gaps: Math.min(MAX_GAPS, Math.floor(found)), check: false} : null;
};

/**
 * The classes of an exercise.
 *
 * @param {?{kind: string, gaps: number, check: boolean}} exercise
 * @returns {string[]}
 */
export const exerciseClasses = (exercise) => {
    if (!exercise) {
        return [];
    }
    if (exercise.kind === 'parsons') {
        return exercise.check ? [PARSONS, ORDERCHECK] : [PARSONS];
    }
    return [`${GAPS}${Math.max(1, Math.min(MAX_GAPS, Math.floor(exercise.gaps) || 1))}`];
};

/**
 * A seed from a text (who and which exercise), from 1 to 2147483646.
 *
 * @param {string} text
 * @returns {number}
 */
export const seedFor = (text) => {
    let h = 7;
    for (let i = 0; i < text.length; i++) {
        h = (h * 31 + text.charCodeAt(i)) % 2147483646;
    }
    return h + 1;
};

/**
 * Park-Miller random whole numbers, the same as in PHP (the product stays below 2^53).
 *
 * @param {number} seed
 * @returns {function(number): number} next(n): from 0 to n - 1
 */
const random = (seed) => {
    let state = Math.abs(Math.trunc(seed)) % 2147483647 || 1;
    return (n) => {
        state = (state * 48271) % 2147483647;
        return state % Math.max(1, n);
    };
};

/**
 * Fisher-Yates, in place.
 *
 * @param {Array} list
 * @param {function(number): number} next
 * @returns {Array} the list
 */
const shuffle = (list, next) => {
    for (let i = list.length - 1; i > 0; i--) {
        const j = next(i + 1);
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
};

/**
 * All blocks of a list, nested ones too, each with its loops and branches empty.
 *
 * @param {Object[]} list
 * @param {Object[]} out the flat list
 */
const flatten = (list, out) => {
    list.filter(Boolean).forEach((block) => {
        const copy = {...block};
        CHILDREN.filter((key) => key in copy).forEach((key) => {
            copy[key] = [];
        });
        if (Array.isArray(copy.cases)) {
            copy.cases = copy.cases.map((c) => (c ? {...c, body: []} : c));
        }
        out.push(copy);
        CHILDREN.forEach((key) => Array.isArray(block[key]) && flatten(block[key], out));
        (Array.isArray(block.cases) ? block.cases : []).forEach((c) => c && Array.isArray(c.body) && flatten(c.body, out));
    });
};

/**
 * The starting algorithm of a Parsons exercise: every block of the solution, out of its place and in a random order.
 *
 * @param {Object} solution
 * @param {number} seed
 * @param {Array<{fn: number, block: Object}>} [extra] wrong blocks, each for the function with that index
 * @returns {Object} program
 */
export const buildParsons = (solution, seed, extra = []) => {
    const model = clone(solution);
    const next = random(seed);
    model.functions.forEach((f, k) => {
        const flat = [];
        flatten(f.body || [], flat);
        extra.filter((e) => e.fn === k).forEach((e) => flat.push(clone(e.block)));
        f.body = shuffle(flat, next);
    });
    // The task is to arrange the blocks, not to read a fixed language.
    delete model.codeLock;
    return model;
};

/**
 * The fields that can be emptied, in the order of the diagram.
 *
 * @param {Object[]} list
 * @param {Array<[Object, string]>} out [block, field]
 */
const collect = (list, out) => {
    list.filter(Boolean).forEach((block) => {
        (FIELDS[block.type] || []).forEach((field) => {
            if (String(block[field] ?? '').trim() !== '') {
                out.push([block, field]);
            }
        });
        CHILDREN.forEach((key) => Array.isArray(block[key]) && collect(block[key], out));
        (Array.isArray(block.cases) ? block.cases : []).forEach((c) => c && Array.isArray(c.body) && collect(c.body, out));
    });
};

/**
 * The fields of an algorithm that can become gaps, in the order of the diagram.
 *
 * @param {Object} program
 * @returns {Array<{id: string, field: string, text: string}>}
 */
export const gapCandidates = (program) => {
    const out = [];
    program.functions.forEach((f) => collect(f.body || [], out));
    return out.map(([block, field]) => ({id: String(block.id || ''), field, text: String(block[field])}));
};

/**
 * The starting algorithm of a fill-the-gaps exercise: some expressions of the solution are emptied.
 *
 * @param {Object} solution
 * @param {number} count number of gaps
 * @param {number} seed
 * @param {Array<[string, string]>} [fields] the [block id, field] the teacher chose; then the seed and count are not used
 * @returns {Object} program
 */
export const buildGaps = (solution, count, seed, fields = []) => {
    const model = clone(solution);
    const candidates = [];
    model.functions.forEach((f) => collect(f.body || [], candidates));
    let chosen = candidates.filter(([block, field]) => fields.some(([id, name]) => id === block.id && name === field));
    if (!chosen.length) {
        const order = shuffle(candidates.map((c, i) => i), random(seed));
        chosen = order.slice(0, Math.max(1, Math.min(MAX_GAPS, count))).map((i) => candidates[i]);
    }
    chosen.forEach(([block, field]) => {
        block[field] = '';
        block.gaps = [...new Set([...(block.gaps || []), field])];
    });
    delete model.codeLock;
    return model;
};

/**
 * The teacher's choices stored with an image.
 *
 * @param {?string} text the value of the attribute
 * @returns {{distractors: Array<{fn: number, block: Object}>, fields: Array<[string, string]>}}
 */
export const parseChoices = (text) => {
    let data = null;
    try {
        data = JSON.parse(text || 'null');
    } catch (e) {
        data = null;
    }
    const distractors = data && Array.isArray(data.distractors) ? data.distractors : [];
    const fields = data && Array.isArray(data.fields) ? data.fields : [];
    return {
        distractors: distractors.filter((d) => d && d.block && typeof d.block.type === 'string').slice(0, MAX_DISTRACTORS),
        fields: fields.filter((f) => Array.isArray(f) && f.length === 2).slice(0, MAX_GAPS),
    };
};

/**
 * The value of the attribute, '' when the teacher chose nothing.
 *
 * @param {?{distractors: (Array|undefined), fields: (Array|undefined)}} choices
 * @returns {string}
 */
export const stringifyChoices = (choices) => {
    const own = Object.fromEntries(Object.entries(choices || {}).filter(([, list]) => Array.isArray(list) && list.length));
    return Object.keys(own).length ? JSON.stringify(own) : '';
};

/**
 * The starting algorithm of an exercise.
 *
 * @param {Object} solution
 * @param {{kind: string, gaps: number, distractors: (Array|undefined), fields: (Array|undefined)}} exercise
 * @param {number} seed
 * @returns {Object} program
 */
export const buildExercise = (solution, exercise, seed) => (exercise.kind === 'parsons'
    ? buildParsons(solution, seed, exercise.distractors) : buildGaps(solution, exercise.gaps, seed, exercise.fields));
