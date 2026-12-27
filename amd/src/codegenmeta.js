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
 * Lightweight language metadata and pseudo-code generator so callers do not eagerly load full codegen.
 *
 * @module tiny_algorithm/codegenmeta
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {t} from './strings';
import {labelOf} from './layout-lazy';

const LANG_META = {
    python: {label: 'Python', ext: 'py'},
    c: {label: 'C', ext: 'c'},
    cpp: {label: 'C++', ext: 'cpp'},
    java: {label: 'Java', ext: 'java'},
    csharp: {label: 'C#', ext: 'cs'},
    javascript: {label: 'JavaScript', ext: 'js'},
    typescript: {label: 'TypeScript', ext: 'ts'},
    php: {label: 'PHP', ext: 'php'},
    pascal: {label: 'Pascal', ext: 'pas'},
    vb: {label: 'Visual Basic', ext: 'vb'},
    go: {label: 'Go', ext: 'go'},
    rust: {label: 'Rust', ext: 'rs'},
    kotlin: {label: 'Kotlin', ext: 'kt'},
};

// Pseudo-code first, then the programming languages.
export const languages = ['pseudo', ...Object.keys(LANG_META)];
export const languageLabels = Object.fromEntries(Object.entries(LANG_META).map(([k, l]) => [k, l.label]));
// The name of pseudo-code is in the language of the user (read when the list is drawn).
Object.defineProperty(languageLabels, 'pseudo', {enumerable: true, get: () => t('pseudocode')});

/**
 * The language the code panel shows first: the one the teacher chose for the diagram, else the last one this browser
 * chose for a new diagram, else Python.
 *
 * @param {Object} program algorithm (its codeLang)
 * @returns {string}
 */
export const defaultLanguage = (program) => {
    if (program && languages.includes(program.codeLang)) {
        return program.codeLang;
    }
    try {
        const last = window.localStorage.getItem('tiny_algorithm_codelang');
        if (languages.includes(last)) {
            return last;
        }
    } catch (e) {
        // No storage: Python.
    }
    return 'python';
};

/**
 * File extension for a generated language.
 *
 * @param {string} lang
 * @returns {string}
 */
export const extensionOf = (lang) => (lang === 'pseudo' ? 'txt' : LANG_META[lang].ext);

/**
 * Is a Declare block a matrix (it has two sizes)?
 *
 * @param {Object} b declare block
 * @returns {boolean}
 */
export const isMatrix = (b) => Boolean(String(b.size || '').trim() && String(b.size2 || '').trim());

/**
 * Trimmed note lines attached to a block.
 *
 * @param {Object} b block
 * @returns {string[]}
 */
export const noteLines = (b) => (typeof b.note === 'string' && b.note.trim() ?
    b.note.trim().split(/\r?\n/).map((line) => line.trim()) : []);

/**
 * The algorithm as pseudo-code.
 *
 * @param {Object} program the algorithm
 * @returns {{text: string, owners: Array}}
 */
export const generatePseudo = (program) => {
    const kw = (key) => t(`pc${key}`);
    const out = [];
    const owners = [];
    let owner = null;
    const emit = (ind, line) => {
        out.push('  '.repeat(ind) + line);
        owners.push(owner);
    };
    const list = (blocks, ind) => blocks.forEach((b) => {
        const outer = owner;
        owner = b.id || null;
        noteLines(b).forEach((line) => emit(ind, `// ${line}`));
        block(b, ind);
        owner = outer;
    });
    const step = (b) => (String(b.step || '1').trim() === '1' ? '' : ` ${kw('step')} ${b.step}`);
    const SIMPLE = {
        declare: (b) => `${kw('declare')} ${labelOf(b)}`, assign: (b) => `${b.target} ← ${b.expr}`,
        input: (b) => `${kw('input')} ${b.target}`, output: (b) => `${kw('output')} ${b.expr}`,
        call: (b) => `${kw('call')} ${b.expr}`, 'return': (b) => `${kw('return')} ${b.expr || ''}`.trim(),
        'break': () => kw('break'), 'continue': () => kw('continue'),
        forward: (b) => `${kw('forward')} ${b.distance}${b.pen === 'up' ? ` (${kw('penup')})` : ''}`,
        turn: (b) => `${kw('turn')} ${kw(b.rotate === 'left' ? 'left' : 'right')} ${b.angle}`,
        pen: (b) => `${kw('pen')} ${b.color}`, home: () => kw('home'), clear: () => kw('clear'),
        open: (b) => `${kw('open')} ${b.file} ${kw({write: 'forwrite', append: 'forappend'}[b.mode] || 'forread')}`,
        read: (b) => `${kw('read')} ${b.target}`, write: (b) => `${kw('write')} ${b.expr}`,
        close: (b) => `${kw('close')} (${kw(b.mode === 'write' ? 'forwrite' : 'forread')})`,
    };
    const block = (b, ind) => {
        if (Object.hasOwn(SIMPLE, b.type)) {
            emit(ind, SIMPLE[b.type](b));
        } else if (b.type === 'comment') {
            String(b.text).split(/\r?\n/).forEach((line) => emit(ind, `// ${line}`));
        } else if (b.type === 'if') {
            emit(ind, `${kw('if')} ${b.cond} ${kw('then')}`);
            list(b.then, ind + 1);
            if (b.else.length) {
                emit(ind, kw('else'));
                list(b.else, ind + 1);
            }
            emit(ind, kw('endif'));
        } else if (b.type === 'switch') {
            emit(ind, `SWITCH ${b.expr}`);
            (b.cases || []).forEach((c) => {
                emit(ind + 1, `CASE ${c.value}:`);
                list(c.body || [], ind + 2);
            });
            if (b.default && b.default.length) {
                emit(ind + 1, `${t('switchdefault').toUpperCase()}:`);
                list(b.default, ind + 2);
            }
            emit(ind, 'END SWITCH');
        } else if (b.type === 'while') {
            emit(ind, `${kw('while')} ${b.cond}`);
            list(b.body, ind + 1);
            emit(ind, kw('endwhile'));
        } else if (b.type === 'dowhile') {
            emit(ind, kw('repeat'));
            list(b.body, ind + 1);
            emit(ind, `${kw('while')} ${b.cond}`);
        } else if (b.type === 'for') {
            emit(ind, `${kw('for')} ${b.variable} ${kw('from')} ${b.start} ${kw('to')} ${b.end}${step(b)}`);
            list(b.body, ind + 1);
            emit(ind, kw('endfor'));
        }
    };
    // The record types first: RECORD Student / name: String / avg: Real / END RECORD.
    (Array.isArray(program.records) ? program.records : []).forEach((def) => {
        emit(0, `${kw('record')} ${def.name}`);
        (def.fields || []).forEach((f) => emit(1, `${f.name}: ${f.type}`));
        emit(0, kw('endrecord'));
        emit(0, '');
    });
    program.functions.forEach((f, i) => {
        if (i) {
            emit(0, '');
        }
        const brackets = (p) => {
            if (p.matrix) {
                return '[,]';
            }
            return p.array ? '[]' : '';
        };
        const params = f.params.map((p) => `${p.name}: ${p.type}${brackets(p)}`).join(', ');
        emit(0, `${kw('function')} ${f.name}(${params})${f.returnType ? `: ${f.returnType}` : ''}`);
        list(f.body, 1);
        emit(0, kw('endfunction'));
    });
    const text = `${out.join('\n')}\n`;
    return {text, owners};
};

/**
 * Pseudo-code text of an algorithm.
 *
 * @param {Object} program
 * @returns {string}
 */
export const pseudoText = (program) => generatePseudo(program).text;
