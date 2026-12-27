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
 * Find-the-bug questions: small changes (mutations) of one expression of an algorithm, the ones the tests notice, and
 * the fix a student types.
 *
 * @module tiny_algorithm/mutate
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {cloneProgram, findBlock, walk} from './model';
import {runTests} from './tests';
import {el, openDialog} from './dialog';
import {t} from './strings';

/** Fields of each kind of block that a mutation may change (the same list is in qtype_algorithm\local\findbug). */
export const MUTABLE_FIELDS = {
    assign: ['expr'], output: ['expr'], 'if': ['cond'], 'switch': ['expr'], 'while': ['cond'], dowhile: ['cond'],
    'for': ['start', 'end', 'step'], call: ['expr'], 'return': ['expr'],
};

/** Most mutations listed. */
export const MAX_MUTATIONS = 300;

/** Operators replaced by others, with the kind of the change. */
const SWAPS = {
    '<': [['<=', 'boundary'], ['>', 'relation']],
    '<=': [['<', 'boundary'], ['>=', 'relation']],
    '>': [['>=', 'boundary'], ['<', 'relation']],
    '>=': [['>', 'boundary'], ['<=', 'relation']],
    '==': [['!=', 'relation']],
    '=': [['<>', 'relation']],
    '!=': [['==', 'relation']],
    '<>': [['=', 'relation']],
    '+': [['-', 'arith']],
    '-': [['+', 'arith']],
    '*': [['/', 'arith']],
    '/': [['*', 'arith']],
    '%': [['/', 'arith']],
    '&&': [['||', 'logic']],
    '||': [['&&', 'logic']],
    'and': [['or', 'logic']],
    'or': [['and', 'logic']],
};

/**
 * The pieces of an expression with their places: numbers, names, operators; texts in quotes are skipped.
 *
 * @param {string} src expression
 * @returns {Array<{t: string, v: string, start: number, end: number}>}
 */
export const lex = (src) => {
    const out = [];
    let i = 0;
    while (i < src.length) {
        const c = src[i];
        let j = i + 1;
        if (/\s/.test(c)) {
            i = j;
            continue;
        }
        if (c === '"' || c === '\'') {
            while (j < src.length && src[j] !== c) {
                j += src[j] === '\\' ? 2 : 1;
            }
            out.push({t: 'str', v: src.slice(i, j + 1), start: i, end: Math.min(src.length, j + 1)});
            i = j + 1;
            continue;
        }
        if (/[0-9]/.test(c)) {
            while (j < src.length && /[0-9.]/.test(src[j])) {
                j++;
            }
            out.push({t: 'num', v: src.slice(i, j), start: i, end: j});
        } else if (/[A-Za-z_]/.test(c)) {
            while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) {
                j++;
            }
            const w = src.slice(i, j);
            out.push({t: ['and', 'or'].includes(w.toLowerCase()) ? 'op' : 'id', v: w, start: i, end: j});
        } else {
            const two = src.slice(i, i + 2);
            j = ['<=', '>=', '<>', '!=', '==', '&&', '||'].includes(two) ? i + 2 : i + 1;
            out.push({t: 'op', v: src.slice(i, j), start: i, end: j});
        }
        i = j;
    }
    return out;
};

/**
 * Does the token before this one end an operand (so a + or - after it is binary)?
 *
 * @param {?Object} prev previous token
 * @returns {boolean}
 */
const endsOperand = (prev) => Boolean(prev) && (['num', 'id', 'str'].includes(prev.t) || prev.v === ')' || prev.v === ']');

/**
 * The changed versions of one expression: an operator replaced, a whole number one more or one less.
 *
 * @param {string} src expression
 * @param {string} [field] the field of the block (the end of a For loop also gets one more and one less)
 * @returns {Array<{text: string, kind: string}>}
 */
export const mutateExpression = (src, field = '') => {
    const text = String(src ?? '');
    const tokens = lex(text);
    const out = [];
    const put = (tok, value, kind) => {
        const changed = text.slice(0, tok.start) + value + text.slice(tok.end);
        if (changed !== text && !out.some((m) => m.text === changed)) {
            out.push({text: changed, kind});
        }
    };
    tokens.forEach((tok, k) => {
        if (tok.t === 'op') {
            const key = /^[a-z]+$/i.test(tok.v) ? tok.v.toLowerCase() : tok.v;
            if ((key === '+' || key === '-') && !endsOperand(tokens[k - 1])) {
                return;
            }
            (SWAPS[key] || []).forEach(([value, kind]) => {
                const cased = /^[A-Z]+$/.test(tok.v) ? value.toUpperCase() : value;
                put(tok, cased, kind);
            });
        } else if (tok.t === 'num' && /^\d+$/.test(tok.v) && tokens[k - 1]?.v !== '[' && tokens[k + 1]?.v !== ']') {
            const n = Number(tok.v);
            put(tok, String(n + 1), 'number');
            if (n > 0) {
                put(tok, String(n - 1), 'number');
            }
        }
    });
    if (field === 'end' && text.trim() !== '' && !/^\d+$/.test(text.trim())) {
        put({start: text.length, end: text.length}, ' - 1', 'boundary');
        put({start: text.length, end: text.length}, ' + 1', 'boundary');
    }
    return out;
};

/** Special field markers for structural mutations (shared with qtype_algorithm\local\findbug). */
export const SWAP_BRANCHES_FIELD = '__swap_branches__';
export const REMOVE_BLOCK_FIELD = '__remove__';
const REMOVABLE_TYPES = new Set(['assign', 'output', 'call', 'break', 'continue']);

/**
 * Every mutation of an algorithm (expression and structural), in the order of the diagram.
 *
 * @param {Object} program algorithm
 * @returns {Array<{block: string, field: string, before: string, after: string, kind: string}>}
 */
export const mutations = (program) => {
    const out = [];
    (program.functions || []).forEach((f) => walk(f.body || [], (b) => {
        (MUTABLE_FIELDS[b.type] || []).forEach((field) => {
            const before = String(b[field] ?? '');
            if (before.trim() === '') {
                return;
            }
            mutateExpression(before, field).forEach((m) => {
                if (out.length < MAX_MUTATIONS) {
                    out.push({block: b.id, field, before, after: m.text, kind: m.kind});
                }
            });
        });
        if (b.type === 'if' && b.then && b.then.length && b.else && b.else.length && out.length < MAX_MUTATIONS) {
            out.push({block: b.id, field: SWAP_BRANCHES_FIELD, before: 'then / else', after: 'else / then', kind: 'branch'});
        }
        if (REMOVABLE_TYPES.has(b.type) && out.length < MAX_MUTATIONS) {
            out.push({block: b.id, field: REMOVE_BLOCK_FIELD, before: b.type, after: '(removed)', kind: 'remove'});
        }
    }));
    return out;
};

/**
 * Remove a block by id from a list of blocks (recursing into child lists).
 *
 * @param {Array} list
 * @param {string} id
 * @returns {boolean}
 */
const removeBlockById = (list, id) => {
    const idx = list.findIndex((b) => b.id === id);
    if (idx >= 0) {
        list.splice(idx, 1);
        return true;
    }
    return list.some((b) => ['then', 'else', 'body', 'default'].some((k) => Array.isArray(b[k]) && removeBlockById(b[k], id)) ||
        (b.cases || []).some((c) => Array.isArray(c.body) && removeBlockById(c.body, id)));
};

/**
 * The algorithm with one mutation (or a fix: several fields of one block) applied; the original stays as it is.
 *
 * @param {Object} program algorithm
 * @param {string} blockId id of the block
 * @param {Object<string, string>} fields new texts by field (only the fields a mutation may change are used)
 * @returns {?Object} the changed algorithm, null when the block is not there
 */
export const withFields = (program, blockId, fields) => {
    const copy = cloneProgram(program);
    if (Object.hasOwn(fields || {}, REMOVE_BLOCK_FIELD)) {
        const removed = (copy.functions || []).some((f) => removeBlockById(f.body || [], blockId));
        return removed ? copy : null;
    }
    const found = findBlock(copy, blockId);
    if (!found) {
        return null;
    }
    if (Object.hasOwn(fields || {}, SWAP_BRANCHES_FIELD) && found.block.type === 'if') {
        const tmp = found.block.then;
        found.block.then = found.block.else;
        found.block.else = tmp;
        return copy;
    }
    (MUTABLE_FIELDS[found.block.type] || []).forEach((field) => {
        if (Object.hasOwn(fields || {}, field)) {
            found.block[field] = String(fields[field]);
        }
    });
    return copy;
};

/**
 * The mutations the tests notice: at least one test fails on the changed algorithm.
 *
 * @param {Object} program the solution
 * @param {Array} tests tests with the expected output
 * @param {Object} [check] what is compared, see tests.checkedOutput
 * @param {string} [lang] UI language for the error messages
 * @returns {Array<{block: string, field: string, before: string, after: string, kind: string, failed: number}>}
 */
export const detectedMutations = (program, tests, check = {}, lang = null) => {
    if (!tests || !tests.length) {
        return [];
    }
    return mutations(program).map((m) => {
        const changed = withFields(program, m.block, {[m.field]: m.after});
        const failed = changed ? runTests(changed, tests, lang, check).filter((r) => !r.pass).length : 0;
        return {...m, failed};
    }).filter((m) => m.failed > 0);
};

/**
 * Does a fix make every test pass?
 *
 * @param {Object} buggy the algorithm with the bug
 * @param {string} blockId the block the student chose
 * @param {Object<string, string>} fields the student's texts by field
 * @param {Array} tests tests with the expected output
 * @param {Object} [check] what is compared
 * @returns {boolean}
 */
export const fixPasses = (buggy, blockId, fields, tests, check = {}) => {
    const fixed = withFields(buggy, blockId, fields);
    return Boolean(fixed) && tests.length > 0 && runTests(fixed, tests, null, check).every((r) => r.pass);
};

/**
 * Mutation testing report for a teacher's test suite: how many small mutations of the solution are caught by the
 * tests, and which mutations survive (pass every test).
 *
 * @param {Object} program the teacher's solution
 * @param {Array} tests tests with expected outputs
 * @param {Object} [check] comparison options
 * @param {string|null} [lang] UI language
 * @returns {{total: number, killed: Array, survived: Array, score: number}}
 */
export const mutationReport = (program, tests, check = {}, lang = null) => {
    const all = mutations(program);
    if (!tests || !tests.length) {
        return {total: all.length, killed: [], survived: all, score: 0};
    }
    const killed = [];
    const survived = [];
    all.forEach((m) => {
        const changed = withFields(program, m.block, {[m.field]: m.after});
        const failed = changed ? runTests(changed, tests, lang, check).filter((r) => !r.pass).length : 0;
        if (failed > 0) {
            killed.push({...m, failed});
        } else {
            survived.push(m);
        }
    });
    const score = all.length ? Math.round((killed.length / all.length) * 100) : 100;
    return {total: all.length, killed, survived, score};
};

/**
 * Open a dialog showing the mutation testing report for the teacher's test suite.
 *
 * @param {HTMLElement} host widget root
 * @param {Object} program teacher's solution
 * @param {Array} tests tests with expected outputs
 * @param {Object} [check] comparison options
 * @param {string|null} [lang] UI language
 */
export const openMutationReport = (host, program, tests, check = {}, lang = null) => {
    if (!tests || !tests.length) {
        openDialog(host, t('muttitle', {}, lang), el('p', {}, t('mutnotests', {}, lang)));
        return;
    }
    const report = mutationReport(program, tests, check, lang);
    const items = report.survived.slice(0, 30).map((m) => el('li', {},
        el('code', {}, `${m.before} \u2192 ${m.after}`), ` (${m.kind})`));
    const body = el('div', {'class': 'tiny_algorithm-mut'},
        el('p', {'class': 'font-weight-bold fw-bold'}, t('mutscore', {
            score: String(report.score), killed: String(report.killed.length), total: String(report.total),
        }, lang)),
        report.survived.length === 0
            ? el('p', {'class': 'text-success'}, t('mutallcaught', {}, lang))
            : el('div', {}, el('p', {}, t('mutsurvived', {count: String(report.survived.length)}, lang)),
                el('ul', {}, ...items)));
    openDialog(host, t('muttitle', {}, lang), body);
};
