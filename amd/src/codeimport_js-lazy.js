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
 * Code to diagram for JavaScript: normalizes school-level JavaScript (let/const/var, function, console.log,
 * prompt, ===/!==, .length, .push, Math.*) into C-family syntax and converts it via codeimport_c.
 *
 * @module     tiny_algorithm/codeimport_js-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {importCFamily} from './codeimport_c-lazy';

/**
 * Detect whether pasted code looks like JavaScript.
 *
 * @param {string} src source code
 * @returns {boolean}
 */
export const looksLikeJS = (src) => {
    const text = String(src || '');
    return /\b(let|const|var)\s+[A-Za-z_]\w*\s*=|\bfunction\s+[A-Za-z_]\w*\s*\(|\bconsole\.log\s*\(|\bprompt\s*\(|===|!==/m
        .test(text);
};

/**
 * Infer a C-family scalar type from a JavaScript initializer expression.
 *
 * @param {string} expr
 * @returns {string}
 */
const inferJsType = (expr) => {
    const t = String(expr || '').trim();
    if (/^(['"]).*\1$/.test(t) || /^`.*`$/.test(t)) {
        return 'string';
    }
    if (/^(true|false)$/.test(t)) {
        return 'bool';
    }
    if (/^-?\d+\.\d+$/.test(t) || /\bparseFloat\s*\(/.test(t)) {
        return 'double';
    }
    return 'int';
};

/**
 * Rewrite JavaScript expressions and statements into C-family syntax accepted by importCFamily.
 *
 * @param {string} src JavaScript source
 * @returns {string}
 */
export const jsToCFamily = (src) => {
    let text = String(src || '').replace(/\r\n?/g, '\n');
    text = text.split('===').join('==').split('!==').join('!=');
    text = text.replace(/\b([A-Za-z_]\w*)\.length\b/g, 'Len($1)');
    text = text.replace(/\b([A-Za-z_]\w*)\.push\s*\(([^)]+)\)/g, 'Append($1, $2)');
    text = text.replace(/\bMath\.pow\s*\(([^,]+),([^)]+)\)/g, '($1 ^ $2)');

    const lines = text.split('\n').map((raw) => {
        const indent = /^(\s*)/.exec(raw)[1];
        const line = raw.trim();
        if (!line || line.startsWith('//')) {
            return raw;
        }
        // Function declaration: function foo(a, b) {
        const fn = /^function\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{?$/.exec(line);
        if (fn) {
            const params = fn[2].trim() ? fn[2].split(',').map((p) => `int ${p.trim()}`).join(', ') : '';
            const brace = line.endsWith('{') ? ' {' : '';
            return `${indent}int ${fn[1]}(${params})${brace}`;
        }
        // Prompt input: let/const/var x = Number(prompt(...)) | parseInt(...) | parseFloat(...) | prompt(...)
        const inpRe = new RegExp(
            '^(?:(?:let|const|var)\\s+)?([A-Za-z_]\\w*)\\s*=\\s*(Number|parseInt|parseFloat)?' +
            '\\s*\\(?\\s*prompt\\s*\\([^)]*\\)\\s*\\)?\\s*;?$'
        );
        const inp = inpRe.exec(line);
        if (inp) {
            const declared = /^(?:let|const|var)\s+/.test(line);
            let ty = inp[2] ? 'int' : 'string';
            if (inp[2] === 'parseFloat') {
                ty = 'double';
            }
            return declared ? `${indent}${ty} ${inp[1]};\n${indent}cin >> ${inp[1]};` : `${indent}cin >> ${inp[1]};`;
        }
        // Output: console.log(expr)
        const log = /^console\.log\s*\((.*)\)\s*;?$/.exec(line);
        if (log) {
            return `${indent}cout << ${log[1].trim()} << endl;`;
        }
        // Array declaration: let a = [1, 2, 3];
        const arr = /^(?:let|const|var)\s+([A-Za-z_]\w*)\s*=\s*\[([^\]]*)\]\s*;?$/.exec(line);
        if (arr) {
            const items = arr[2].trim();
            const first = items.split(',')[0] || '0';
            const ty = inferJsType(first);
            return `${indent}${ty} ${arr[1]}[] = {${items}};`;
        }
        // For loop with let/var: for (let i = 0; i < n; i++)
        if (/^for\s*\(\s*(?:let|var)\s+/.test(line)) {
            return `${indent}${line.replace(/^for\s*\(\s*(?:let|var)\s+/, 'for (int ')}`;
        }
        // Scalar variable declaration: let/const/var x = expr;
        const decl = /^(?:let|const|var)\s+([A-Za-z_]\w*)\s*=\s*(.+?);?$/.exec(line);
        if (decl) {
            const ty = inferJsType(decl[2]);
            return `${indent}${ty} ${decl[1]} = ${decl[2]};`;
        }
        return raw;
    });

    const out = lines.join('\n');
    if (/\bint\s+main\s*\(/.test(out)) {
        return out;
    }
    return `int main() {\n${out}\n}`;
};

/**
 * Convert JavaScript source code to a flowchart program model.
 *
 * @param {string} src JavaScript source code
 * @param {Object} [opts] options passed to importCFamily
 * @returns {{program: Object, blocks: number, skipped: Array, lines: ?Map}}
 */
export const importJavaScript = (src, opts = {}) => importCFamily(jsToCFamily(src), {...opts, guessed: true});
