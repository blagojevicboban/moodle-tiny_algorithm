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
 * Wrong blocks of a Parsons exercise: a block of the solution with one small mistake, a changed comparison or number or a
 * wrong variable.
 *
 * @module     tiny_algorithm/distractors-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {cloneProgram, walk} from './model';
import {MUTABLE_FIELDS, lex, mutateExpression} from './mutate';
import {signature} from './order-lazy';
import {MAX_DISTRACTORS} from './exercise-lazy';

// Words of an expression that are not variables.
const WORDS = ['true', 'false', 'not', 'div', 'mod', 'and', 'or'];

/**
 * The variables an expression reads: names that are not words of the language or calls of a function.
 *
 * @param {string} text
 * @returns {Array<{v: string, start: number, end: number}>}
 */
const variables = (text) => lex(text).filter((tok) => tok.t === 'id' && !WORDS.includes(tok.v.toLowerCase()) &&
    !text.slice(tok.end).trimStart().startsWith('(') && text[tok.start - 1] !== '.');

/**
 * The versions of an expression with one variable replaced by another one of the same function.
 *
 * @param {string} text
 * @param {string[]} names variables of the function
 * @returns {string[]}
 */
const swapped = (text, names) => variables(text).flatMap((tok) => names.filter((name) => name !== tok.v)
    .map((name) => text.slice(0, tok.start) + name + text.slice(tok.end)));

/**
 * The blocks of a function that a mistake can be made in, each with its loops and branches empty.
 *
 * @param {Object} fn
 * @returns {{blocks: Object[], names: string[]}} names are the variables of the function
 */
const material = (fn) => {
    const blocks = [];
    const names = new Set((fn.params || []).map((p) => String(p.name || p)));
    walk(fn.body || [], (block) => {
        const copy = {...block};
        ['then', 'else', 'body', 'default'].filter((key) => key in copy).forEach((key) => {
            copy[key] = [];
        });
        if (Array.isArray(copy.cases)) {
            copy.cases = copy.cases.map((c) => (c ? {...c, body: []} : c));
        }
        blocks.push(copy);
        ['expr', 'cond', 'target', 'start', 'end'].forEach((key) => variables(String(block[key] ?? ''))
            .forEach((tok) => names.add(tok.v)));
        if (block.type === 'for' && block.var) {
            names.add(block.var);
        }
    });
    return {blocks, names: [...names].filter((name) => /^[A-Za-z_]\w*$/.test(name))};
};

/**
 * Wrong blocks of an algorithm. The same algorithm, count and seed give the same blocks, and no wrong block does the
 * same as a block of the solution.
 *
 * @param {Object} program the solution
 * @param {number} count how many, at most MAX_DISTRACTORS
 * @param {number} seed
 * @returns {Array<{fn: number, block: Object}>} see buildParsons
 */
export const makeDistractors = (program, count, seed) => {
    const model = cloneProgram(program);
    const real = new Set();
    const candidates = [];
    model.functions.forEach((fn, k) => {
        const {blocks, names} = material(fn);
        blocks.forEach((block) => {
            real.add(signature(block));
            (MUTABLE_FIELDS[block.type] || []).forEach((field) => {
                const text = String(block[field] ?? '');
                if (text.trim() !== '') {
                    const texts = [...mutateExpression(text, field).map((m) => m.text), ...swapped(text, names)];
                    candidates.push({fn: k, block, field, texts});
                }
            });
        });
    });
    let state = Math.abs(Math.trunc(seed)) % 2147483647 || 1;
    const next = (n) => {
        state = (state * 48271) % 2147483647;
        return state % Math.max(1, n);
    };
    const made = [];
    const want = Math.max(0, Math.min(MAX_DISTRACTORS, Math.floor(count) || 0));
    for (let tries = 0; made.length < want && candidates.length && tries < 60; tries++) {
        const {fn, block, field, texts} = candidates[next(candidates.length)];
        if (!texts.length) {
            continue;
        }
        const copy = {...block, [field]: texts[next(texts.length)], id: `${block.id}x${made.length + 1}`};
        delete copy.note;
        delete copy.locked;
        const what = signature(copy);
        if (!real.has(what)) {
            real.add(what);
            made.push({fn, block: copy});
        }
    }
    return made;
};
