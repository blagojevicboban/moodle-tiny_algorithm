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
 * Pseudocode to diagram: the pseudocode of a school textbook (English or Serbian keywords) is rewritten as Python and
 * made into a flowchart by tiny_algorithm/codeimport. Blocks end with "end if", "end while", "end for", "end function",
 * "next" or "until"; assignments are written x <- 1, x := 1 or x = 1; conditions may use = for equality, <>, and, or,
 * not, mod and div. A line that is not understood is passed on, so the importer reports it and keeps it as a comment.
 *
 * @module tiny_algorithm/codeimport_pseudo
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {importPython} from './codeimport';

/** The type words of a declaration and the first value a variable of that type gets. */
const TYPES = {integer: '0', int: '0', real: '0.0', float: '0.0', double: '0.0', string: '""', text: '""', boolean: 'False',
    bool: 'False', cio: '0', realan: '0.0', tekst: '""', logicki: 'False'};

const KEY = {
    close: new RegExp('^(end\\s*(if|while|for|function|procedure|sub|repeat|do)|endif|endwhile|endfor|endfunction|' +
        'endprocedure|next(\\s+\\w+)?|kraj\\s*(ako|dok|za|funkcije|procedure)|krajako|krajdok|krajza|end)$', 'i'),
    elseif: /^(else\s*if|elseif|elif|inace\s+ako|inače\s+ako)\s+(.+?)\s*(then|onda)?\s*:?$/i,
    otherwise: /^(else|inace|inače)\s*:?$/i,
    ifLine: /^(if|ako)\s+(.+?)\s*(then|onda)?\s*:?$/i,
    whileLine: /^(while|dok)\s+(.+?)\s*(do|radi)?\s*:?$/i,
    repeat: /^(repeat|ponavljaj|do)$/i,
    until: /^(until|sve\s+dok\s+ne|dok\s+ne)\s+(.+)$/i,
    forLine: new RegExp('^(for|za)\\s+(?:each\\s+)?(\\w+)\\s*(?:=|:=|<-|←|from|od)\\s*(.+?)\\s+(to|do|downto|dole\\s+do)\\s+' +
        '(.+?)(?:\\s+(?:step|korak)\\s+(.+?))?\\s*(?:do|radi)?\\s*:?$', 'i'),
    funcLine: /^(function|procedure|funkcija|procedura)\s+(\w+)\s*\((.*)\)\s*(?::\s*\w+|returns\s+\w+|vraca\s+\w+)?\s*:?$/i,
    ret: /^(return|vrati|rezultat)\b\s*(.*)$/i,
    jump: /^(break|continue|prekini|nastavi)$/i,
    read: /^(input|read|scan|get|ucitaj|učitaj|unesi|citaj|čitaj)\s+(.+)$/i,
    write: /^(print|println|output|write|writeln|display|show|ispisi|ispiši|prikazi|prikaži|pisi|piši|ispis)\b\s*(.*)$/i,
    declare: /^(?:declare\s+|var\s+|dim\s+)?(integer|int|real|float|double|string|text|boolean|bool|cio|tekst|logicki)\s+(.+)$/i,
    skip: /^(algorithm|algoritam|program|begin|start|pocetak|početak|stop|kraj|end\s+algorithm)(\s+\w+)?$/i,
};

/**
 * Split a text at the top-level commas (outside strings and brackets).
 *
 * @param {string} text
 * @param {RegExp} [sep] separator characters
 * @returns {string[]}
 */
const splitTop = (text, sep = /,/) => {
    const parts = [];
    let depth = 0;
    let quote = '';
    let cur = '';
    for (const ch of String(text)) {
        if (quote) {
            quote = ch === quote ? '' : quote;
        } else if (ch === '"' || ch === "'") {
            quote = ch;
        } else if ('([{'.includes(ch)) {
            depth++;
        } else if (')]}'.includes(ch)) {
            depth--;
        } else if (depth === 0 && sep.test(ch)) {
            parts.push(cur.trim());
            cur = '';
            continue;
        }
        cur += ch;
    }
    parts.push(cur.trim());
    return parts.filter((p) => p !== '');
};

/**
 * An expression of the pseudocode as a Python expression.
 *
 * @param {string} text
 * @param {boolean} [condition] a single = is a comparison
 * @returns {string}
 */
export const expr = (text, condition = false) => String(text).split(/("[^"]*"|'[^']*')/).map((part, i) => {
    if (i % 2) {
        return part;
    }
    let s = part.replace(/<>|≠/g, '!=').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/\^/g, '**')
        .replace(/\bAND\b/gi, 'and').replace(/\bOR\b/gi, 'or').replace(/\bNOT\b/gi, 'not').replace(/\bMOD\b/gi, '%')
        .replace(/\bDIV\b/gi, '//').replace(/\btrue\b/gi, 'True').replace(/\bfalse\b/gi, 'False');
    if (condition) {
        s = s.replace(/(^|[^<>=!:])=(?!=)/g, '$1==');
    }
    return s;
}).join('');

/**
 * The argument of a print as one Python call. Values joined with & become one f-string (so no spaces are added);
 * values separated by commas are printed with a space between them.
 *
 * @param {string} raw what follows the keyword
 * @returns {string}
 */
const printCall = (raw) => {
    // print(a, b) and print a, b are the same; print (a) + 1 keeps its parentheses.
    const open = /^\((.*)\)$/.exec(raw.trim());
    const text = open && splitTop(open[1]).length && !/\)\s*[^,)]/.test(open[1]) && !/^[^(]*\)/.test(open[1]) ? open[1] : raw;
    const args = splitTop(text);
    const joined = args.map((a) => splitTop(a, /&/));
    if (joined.every((p) => p.length === 1)) {
        return `print(${args.map((a) => expr(a)).join(', ')})`;
    }
    // A text with & in it: one f-string, unless a text holds quotes or braces that cannot go in one.
    const flat = joined.flat();
    const strings = flat.filter((p) => /^"[^"]*"$/.test(p) || /^'[^']*'$/.test(p));
    if (strings.some((p) => /[{}"]/.test(p.slice(1, -1)))) {
        return `print(${args.map((a) => expr(a.replace(/&/g, ','))).join(', ')})`;
    }
    const piece = (p) => (strings.includes(p) ? p.slice(1, -1) : `{${expr(p)}}`);
    return `print(f"${joined.map((parts) => parts.map(piece).join('')).join(' ')}")`;
};

/**
 * Rewrite pseudocode as Python.
 *
 * @param {string} code pseudocode
 * @returns {string} Python
 */
export const pseudoToPython = (code) => {
    const out = [];
    const stack = [];
    const types = new Map();
    const emit = (text, depth = stack.length) => out.push(`${'    '.repeat(depth)}${text}`);
    const lines = String(code || '').replace(/\r/g, '').split('\n');
    for (const raw of lines) {
        // Comments: // text, # text and -- text keep their text.
        const cut = raw.search(/\/\/|#/);
        const body = cut < 0 ? raw : raw.slice(0, cut);
        const comment = cut < 0 ? '' : raw.slice(cut + (raw[cut] === '#' ? 1 : 2)).trim();
        const line = body.trim().replace(/;$/, '');
        if (!line) {
            if (comment) {
                emit(`# ${comment}`);
            }
            continue;
        }
        let m;
        if (KEY.skip.test(line) && !stack.length) {
            continue;
        } else if (KEY.close.test(line)) {
            if (stack.length) {
                stack.pop();
            }
        } else if ((m = KEY.elseif.exec(line))) {
            stack.pop();
            emit(`elif ${expr(m[2], true)}:`);
            stack.push('if');
        } else if (KEY.otherwise.test(line)) {
            stack.pop();
            emit('else:');
            stack.push('if');
        } else if ((m = KEY.until.exec(line)) && stack[stack.length - 1] === 'repeat') {
            emit(`if ${expr(m[2], true)}:`);
            emit('break', stack.length + 1);
            stack.pop();
        } else if ((m = KEY.ifLine.exec(line))) {
            emit(`if ${expr(m[2], true)}:`);
            stack.push('if');
        } else if ((m = KEY.whileLine.exec(line))) {
            emit(`while ${expr(m[2], true)}:`);
            stack.push('while');
        } else if (KEY.repeat.test(line)) {
            emit('while True:');
            stack.push('repeat');
        } else if ((m = KEY.forLine.exec(line))) {
            const [, , v, from, dir, to, step] = m;
            const down = /downto|dole/i.test(dir) || (step && /^\s*-/.test(step));
            const a = expr(from);
            const b = /^-?\d+$/.test(to.trim()) ? String(Number(to) + (down ? -1 : 1)) : `${expr(to)} ${down ? '-' : '+'} 1`;
            const s = step ? expr(step) : (down ? '-1' : '');
            emit(`for ${v} in range(${a}, ${b}${s ? `, ${s}` : ''}):`);
            stack.push('for');
        } else if ((m = KEY.funcLine.exec(line))) {
            const params = splitTop(m[3]).map((p) => p.replace(/^.*?(\w+)\s*(?::.*)?$/, '$1').replace(/\[\]/g, ''));
            emit(`def ${m[2]}(${params.join(', ')}):`);
            stack.push('def');
        } else if ((m = KEY.ret.exec(line))) {
            emit(`return${m[2] ? ` ${expr(m[2])}` : ''}`);
        } else if (KEY.jump.test(line)) {
            emit(/^(break|prekini)$/i.test(line) ? 'break' : 'continue');
        } else if ((m = KEY.read.exec(line))) {
            splitTop(m[2]).forEach((v) => {
                const kind = types.get(v.replace(/\[.*$/, '').toLowerCase()) || '0';
                emit(`${v} = ${kind === '0.0' ? 'float(input())' : (kind === '""' ? 'input()' : 'int(input())')}`);
            });
        } else if ((m = KEY.write.exec(line)) && !/^\s*(<-|:=|=)/.test(m[2])) {
            emit(printCall(m[2]));
        } else if ((m = KEY.declare.exec(line)) && !/[<:]?=/.test(line)) {
            const initial = TYPES[m[1].toLowerCase()];
            splitTop(m[2]).forEach((v) => {
                const arr = /^(\w+)\s*\[\s*([^\]]+?)\s*\]$/.exec(v);
                const name = arr ? arr[1] : v.trim();
                types.set(name.toLowerCase(), initial);
                // Only an array or a real number needs a first value: the other types are found from the values given.
                if (arr) {
                    emit(`${name} = [${initial}] * ${expr(arr[2])}`);
                } else if (initial === '0.0') {
                    emit(`${name} = ${initial}`);
                }
            });
        } else if (/(<-|:=|←)/.test(line)) {
            const [lhs, ...rhs] = line.split(/\s*(?:<-|:=|←)\s*/);
            emit(`${lhs.trim()} = ${expr(rhs.join(' '))}`);
        } else if (/^[\w\[\], +\-*]+\s*=[^=]/.test(line)) {
            const at = line.indexOf('=');
            emit(`${line.slice(0, at).trim()} = ${expr(line.slice(at + 1))}`);
        } else {
            emit(expr(line));
        }
        if (comment) {
            emit(`# ${comment}`);
        }
    }
    return out.join('\n');
};

/**
 * Does a text look like pseudocode (end if, end while, <-, :=, then, next)?
 *
 * @param {string} src
 * @returns {boolean}
 */
export const looksLikePseudo = (src) => {
    const text = String(src);
    const ends = new RegExp('^\\s*(end\\s*(if|while|for|function)|endif|endwhile|endfor|next\\b|' +
        'kraj\\s*(ako|dok|za)|repeat\\b|until\\b)', 'im');
    return ends.test(text) || /<-|:=|←/.test(text) || /\b(then|onda)\s*$/im.test(text);
};

/**
 * A flowchart made from pseudocode.
 *
 * @param {string} code pseudocode
 * @param {{name: string}} [opts]
 * @returns {{program: Object, blocks: number, warnings: Array}}
 */
export const importPseudocode = (code, opts = {}) => importPython(pseudoToPython(code), opts);
