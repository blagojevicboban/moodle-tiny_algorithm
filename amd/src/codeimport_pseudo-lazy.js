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
 * @module tiny_algorithm/codeimport_pseudo-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {importPython} from './codeimport';
import {walk} from './model';

/** The type words of a declaration and the first value a variable of that type gets. */
const TYPES = {'integer': '0', 'int': '0', 'real': '0.0', 'float': '0.0', 'double': '0.0', 'string': '""', 'text': '""',
    'boolean': 'False', 'bool': 'False', 'cio': '0', 'realan': '0.0', 'tekst': '""', 'logicki': 'False'};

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
    // A print(a, b) and a print a, b are the same; print (a) + 1 keeps its parentheses.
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
 * The range() of a For line: the end is one past the last value, or one before it when counting down.
 *
 * @param {string[]} m match of KEY.forLine
 * @returns {string}
 */
const forRange = (m) => {
    const [, , , from, dir, to, step] = m;
    const down = /downto|dole/i.test(dir) || Boolean(step && /^\s*-/.test(step));
    let end = `${expr(to)} ${down ? '-' : '+'} 1`;
    if (/^-?\d+$/.test(to.trim())) {
        end = String(Number(to) + (down ? -1 : 1));
    }
    let by = '';
    if (step) {
        by = `, ${expr(step)}`;
    } else if (down) {
        by = ', -1';
    }
    return `range(${expr(from)}, ${end}${by})`;
};

/**
 * The Python that reads a variable: a real number or a text when it was declared so, else a whole number.
 *
 * @param {string} name variable (may have an index)
 * @param {Map<string, string>} types first values of the declared variables
 * @returns {string}
 */
const readCall = (name, types) => {
    const kind = types.get(name.replace(/\[.*$/, '').toLowerCase()) || '0';
    const call = {'0.0': 'float(input())', '""': 'input()'}[kind] || 'int(input())';
    return `${name} = ${call}`;
};

/**
 * The lines of a declaration: an array or a real number gets a first value, the other types are found from the values given.
 *
 * @param {string[]} m match of KEY.declare
 * @param {Map<string, string>} types first values of the declared variables (filled in)
 * @returns {string[]}
 */
const declareLines = (m, types) => {
    const initial = TYPES[m[1].toLowerCase()];
    const lines = [];
    splitTop(m[2]).forEach((v) => {
        const arr = /^(\w+)\s*\[\s*([^\]]+?)\s*\]$/.exec(v);
        const name = arr ? arr[1] : v.trim();
        types.set(name.toLowerCase(), initial);
        if (arr) {
            lines.push(`${name} = [${initial}] * ${expr(arr[2])}`);
        } else if (initial === '0.0') {
            lines.push(`${name} = ${initial}`);
        }
    });
    return lines;
};

/**
 * The handlers of the kinds of lines, tried in order: test(line, state) gives the match (or true), run(match, state)
 * writes the Python. state is {stack, types, emit}.
 */
const HANDLERS = [
    {test: (l, st) => KEY.skip.test(l) && !st.stack.length, run: () => null},
    {test: (l) => KEY.close.test(l), run: (m, st) => st.stack.pop()},
    {test: (l) => KEY.elseif.exec(l), run: (m, st) => {
        st.stack.pop();
        st.emit(`elif ${expr(m[2], true)}:`);
        st.stack.push('if');
    }},
    {test: (l) => KEY.otherwise.test(l), run: (m, st) => {
        st.stack.pop();
        st.emit('else:');
        st.stack.push('if');
    }},
    {test: (l, st) => st.stack[st.stack.length - 1] === 'repeat' && KEY.until.exec(l), run: (m, st) => {
        st.emit(`if ${expr(m[2], true)}:`);
        st.emit('break', st.stack.length + 1);
        st.stack.pop();
    }},
    {test: (l) => KEY.ifLine.exec(l), run: (m, st) => {
        st.emit(`if ${expr(m[2], true)}:`);
        st.stack.push('if');
    }},
    {test: (l) => KEY.whileLine.exec(l), run: (m, st) => {
        st.emit(`while ${expr(m[2], true)}:`);
        st.stack.push('while');
    }},
    {test: (l) => KEY.repeat.test(l), run: (m, st) => {
        st.emit('while True:');
        st.stack.push('repeat');
    }},
    {test: (l) => KEY.forLine.exec(l), run: (m, st) => {
        st.emit(`for ${m[2]} in ${forRange(m)}:`);
        st.stack.push('for');
    }},
    {test: (l) => KEY.funcLine.exec(l), run: (m, st) => {
        const params = splitTop(m[3]).map((p) => p.replace(/^.*?(\w+)\s*(?::.*)?$/, '$1').replace(/\[\]/g, ''));
        st.emit(`def ${m[2]}(${params.join(', ')}):`);
        st.stack.push('def');
    }},
    {test: (l) => KEY.ret.exec(l), run: (m, st) => st.emit(`return${m[2] ? ` ${expr(m[2])}` : ''}`)},
    {test: (l) => KEY.jump.test(l), run: (m, st, l) => st.emit(/^(break|prekini)$/i.test(l) ? 'break' : 'continue')},
    {test: (l) => KEY.read.exec(l), run: (m, st) => splitTop(m[2]).forEach((v) => st.emit(readCall(v, st.types)))},
    {test: (l) => {
        const m = KEY.write.exec(l);
        return m && !/^\s*(<-|:=|=)/.test(m[2]) ? m : null;
    }, run: (m, st) => st.emit(printCall(m[2]))},
    {test: (l) => !/[<:]?=/.test(l) && KEY.declare.exec(l), run: (m, st) => declareLines(m, st.types).forEach((x) => st.emit(x))},
    {test: (l) => /(<-|:=|←)/.test(l), run: (m, st, l) => {
        const [lhs, ...rhs] = l.split(/\s*(?:<-|:=|←)\s*/);
        st.emit(`${lhs.trim()} = ${expr(rhs.join(' '))}`);
    }},
    {test: (l) => /^[\w[\], +\-*]+\s*=[^=]/.test(l), run: (m, st, l) => {
        const at = l.indexOf('=');
        st.emit(`${l.slice(0, at).trim()} = ${expr(l.slice(at + 1))}`);
    }},
    {test: () => true, run: (m, st, l) => st.emit(expr(l))},
];

/**
 * Rewrite pseudocode as Python.
 *
 * @param {string} code pseudocode
 * @returns {string} Python
 */
export const pseudoToPython = (code) => pseudoToPythonMapped(code).python;

/**
 * Pseudocode to Python, with the pseudocode line of every Python line.
 *
 * @param {string} code pseudocode
 * @returns {{python: string, map: number[]}} map[k] is the 1-based pseudocode line of Python line k + 1
 */
export const pseudoToPythonMapped = (code) => {
    const out = [];
    const map = [];
    let current = 0;
    const state = {stack: [], types: new Map()};
    state.emit = (text, depth = state.stack.length) => {
        out.push(`${'    '.repeat(depth)}${text}`);
        map.push(current);
    };
    for (const raw of String(code || '').replace(/\r/g, '').split('\n')) {
        current++;
        // The comments: // text and # text keep their text.
        const cut = raw.search(/\/\/|#/);
        const line = (cut < 0 ? raw : raw.slice(0, cut)).trim().replace(/;$/, '');
        const comment = cut < 0 ? '' : raw.slice(cut + (raw[cut] === '#' ? 1 : 2)).trim();
        if (line) {
            for (const h of HANDLERS) {
                const m = h.test(line, state);
                if (m) {
                    h.run(m, state, line);
                    break;
                }
            }
        }
        if (comment) {
            state.emit(`# ${comment}`);
        }
    }
    return {python: out.join('\n'), map};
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
 * @param {{name: string, lines: boolean}} [opts] lines: every block keeps the line of the pseudocode (block.line)
 * @returns {{program: Object, blocks: number, warnings: Array}}
 */
export const importPseudocode = (code, opts = {}) => {
    const {python, map} = pseudoToPythonMapped(code);
    const result = importPython(python, opts);
    // The lines of the blocks and of the warnings are the lines of the pseudocode, not of the Python made from it.
    const line = (n) => map[n - 1] || n;
    result.warnings.forEach((w) => {
        w.line = line(w.line);
    });
    if (opts.lines) {
        result.program.functions.forEach((f) => walk(f.body, (b) => {
            if (b.line !== undefined) {
                b.line = line(b.line);
            }
        }));
    }
    return result;
};
