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
 * Scratch 3 project to algorithm. The scripts of a .sb3 file (a zip with project.json) or of a project.json are
 * rewritten as pseudocode (variables, say and ask, if, repeat, forever, repeat until, my blocks, the operators) and the
 * pseudocode becomes blocks with tiny_algorithm/codeimport_pseudo. A block that has no counterpart (motion, sound, lists,
 * sensing) stays as a comment and is listed.
 *
 * @module tiny_algorithm/scratchimport-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {importPseudocode} from './codeimport_pseudo-lazy';
import {t} from './strings';

/** The largest project.json that is read. */
const MAX_JSON = 8 * 1024 * 1024;

const FUNCTIONS = {sqrt: 'sqrt', abs: 'abs', floor: 'floor', ceiling: 'ceiling', sin: 'sin', cos: 'cos', tan: 'tan',
    ln: 'log', 'e ^': 'exp'};
const BINARY = {'operator_add': '+', 'operator_subtract': '-', 'operator_multiply': '*', 'operator_divide': '/',
    'operator_mod': 'mod', 'operator_lt': '<', 'operator_gt': '>', 'operator_equals': '==', 'operator_and': 'and',
    'operator_or': 'or'};
const LOOP_NAMES = ['i', 'j', 'k', 'm', 'p', 'q'];

/**
 * The bytes of a file in a zip (stored or deflated).
 *
 * @param {Uint8Array} bytes the zip
 * @param {string} name file name inside
 * @returns {Promise<Uint8Array>}
 */
export const unzipEntry = async(bytes, name) => {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = bytes.length - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) {
        end--;
    }
    if (end < 0) {
        throw new Error(t('importnoscratch'));
    }
    let at = view.getUint32(end + 16, true);
    const count = view.getUint16(end + 10, true);
    for (let i = 0; i < count && at + 46 <= bytes.length; i++) {
        const method = view.getUint16(at + 10, true);
        const size = view.getUint32(at + 20, true);
        const nameLen = view.getUint16(at + 28, true);
        const extraLen = view.getUint16(at + 30, true);
        const commentLen = view.getUint16(at + 32, true);
        const local = view.getUint32(at + 42, true);
        const entry = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));
        if (entry === name) {
            if (size > MAX_JSON) {
                throw new Error(t('importnoscratch'));
            }
            const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
            const data = bytes.subarray(start, start + size);
            if (method === 0) {
                return data;
            }
            const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
            return new Uint8Array(await new Response(stream).arrayBuffer());
        }
        at += 46 + nameLen + extraLen + commentLen;
    }
    throw new Error(t('importnoscratch'));
};

/**
 * A name that can be a variable or a function of the algorithm.
 *
 * @param {string} text any text
 * @returns {string}
 */
const ident = (text) => {
    const s = String(text).replace(/%[snb]/g, ' ').trim().replace(/\W+/g, '_').replace(/^_+|_+$/g, '');
    return /^[A-Za-z_]/.test(s) ? s : `v_${s}`;
};

/**
 * Project to pseudocode.
 *
 * @param {Object} project the content of project.json
 * @param {{skipPrompts?: boolean}} [opts] import options
 * @returns {{code: string, warnings: string[]}}
 */
export const scratchToPseudo = (project, opts = {}) => {
    const targets = (project && project.targets) || [];
    const stage = targets.find((tg) => tg.isStage);
    const hasFlag = (tg) => Object.values(tg.blocks || {}).some((b) => b.opcode === 'event_whenflagclicked');
    const sprites = targets.filter((tg) => !tg.isStage && Object.keys(tg.blocks || {}).length);
    const target = sprites.find(hasFlag) || (stage && hasFlag(stage) ? stage : null) || sprites[0] ||
        (stage && Object.keys(stage.blocks || {}).length ? stage : null);
    if (!target) {
        throw new Error(t('importnoscratch'));
    }
    const warnings = [];
    const blocks = target.blocks;
    const assigned = new Map();
    const initialVals = new Map();
    const rawVars = {...(stage ? stage.variables : {}), ...target.variables};
    const vars = new Set(Object.values(rawVars).map((v) => {
        const name = ident(v[0]);
        if (v.length > 1) {
            initialVals.set(name, v[1]);
        }
        return name;
    }));
    const loops = new Set();
    let depth = 0;
    let usesAnswer = false;
    const lines = [];
    const note = (opcode) => {
        const msg = t('importscratchskipped', {block: opcode});
        if (!warnings.includes(msg)) {
            warnings.push(msg);
        }
        lines.push(`// ${opcode}`);
    };
    const number = (v) => (String(v).trim() !== '' && Number.isFinite(Number(v)) ? String(Number(v)) : null);

    // The value of an input: a block, a number, a text or a variable.
    const ex = (input, forPrint = false) => {
        if (!input || !input[1]) {
            return '0';
        }
        const v = input[1];
        if (Array.isArray(v)) {
            if (v[0] === 12) {
                vars.add(ident(v[1]));
                return ident(v[1]);
            }
            const n = number(v[1]);
            if (n !== null) {
                return n;
            }
            return v[0] === 10 ? JSON.stringify(String(v[1])) : '0';
        }
        return reporter(blocks[v], forPrint);
    };
    const reporter = (b, forPrint) => {
        if (!b) {
            return '0';
        }
        const inp = b.inputs || {};
        const f = (name) => ex(inp[name]);
        switch (b.opcode) {
            case 'data_variable':
                vars.add(ident(b.fields.VARIABLE[0]));
                return ident(b.fields.VARIABLE[0]);
            case 'sensing_answer':
                usesAnswer = true;
                return 'answer';
            case 'argument_reporter_string_number':
            case 'argument_reporter_boolean':
                return ident(b.fields.VALUE[0]);
            case 'operator_join': {
                const parts = `${ex(inp.STRING1, true)} & ${ex(inp.STRING2, true)}`;
                return forPrint ? parts : `(${parts})`;
            }
            case 'operator_not':
                return `not (${ex(inp.OPERAND)})`;
            case 'operator_random':
                return `(${f('FROM')} + random(${f('TO')} - ${f('FROM')} + 1))`;
            case 'operator_round':
                return `round(${f('NUM')})`;
            case 'operator_mathop': {
                const fn = FUNCTIONS[b.fields.OPERATOR[0]];
                if (fn) {
                    return `${fn}(${f('NUM')})`;
                }
                break;
            }
            default:
                if (BINARY[b.opcode]) {
                    const names = b.opcode.startsWith('operator_') && /^(operator_(lt|gt|equals|and|or))$/.test(b.opcode) ?
                        ['OPERAND1', 'OPERAND2'] : ['NUM1', 'NUM2'];
                    return `(${f(names[0])} ${BINARY[b.opcode]} ${f(names[1])})`;
                }
        }
        note(b.opcode);
        return '0';
    };

    const body = (id) => {
        let cur = id;
        while (cur && blocks[cur]) {
            const next = statement(blocks[cur]);
            cur = next !== undefined ? next : blocks[cur].next;
        }
    };
    const substack = (b, name) => {
        const s = b.inputs && b.inputs[name];
        body(s && typeof s[1] === 'string' ? s[1] : null);
    };
    const setVar = (name, value) => {
        assigned.set(name, [...(assigned.get(name) || []), value]);
        lines.push(`${name} = ${value}`);
    };
    const varName = (b) => {
        const name = ident(b.fields.VARIABLE[0]);
        vars.add(name);
        return name;
    };
    const block = (b, head, name, tail) => {
        lines.push(head);
        substack(b, name);
        if (tail) {
            tail();
        }
    };
    const SAY = (b) => lines.push(`print ${ex(b.inputs.MESSAGE, true)}`);
    const handlers = {
        'data_setvariableto': (b) => setVar(varName(b), ex(b.inputs.VALUE)),
        'data_changevariableby': (b) => setVar(varName(b), `${varName(b)} + ${ex(b.inputs.VALUE)}`),
        'looks_say': SAY,
        'looks_sayforsecs': SAY,
        'looks_think': SAY,
        'looks_thinkforsecs': SAY,
        'sensing_askandwait': (b) => {
            const q = ex(b.inputs.QUESTION);
            const nextBlock = b.next ? blocks[b.next] : null;
            const nextVal = nextBlock && nextBlock.opcode === 'data_setvariableto' && nextBlock.inputs && nextBlock.inputs.VALUE
                ? nextBlock.inputs.VALUE[1] : null;
            const readsAnswer = typeof nextVal === 'string' && blocks[nextVal] && blocks[nextVal].opcode === 'sensing_answer';
            if (readsAnswer) {
                const targetVar = varName(nextBlock);
                const stripped = q.replace(/^"|"$/g, '').replace(/[?:\s]+$/g, '').toLowerCase();
                if (!opts.skipPrompts && /^"./.test(q) && stripped !== targetVar.toLowerCase()) {
                    lines.push(`print ${q}`);
                }
                lines.push(`read ${targetVar}`);
                return nextBlock.next || null;
            }
            if (!opts.skipPrompts && /^"./.test(q)) {
                lines.push(`print ${q}`);
            }
            usesAnswer = true;
            lines.push('read answer');
            return undefined;
        },
        'control_if': (b) => {
            block(b, `if ${ex(b.inputs.CONDITION)} then`, 'SUBSTACK');
            lines.push('end if');
        },
        'control_if_else': (b) => {
            block(b, `if ${ex(b.inputs.CONDITION)} then`, 'SUBSTACK', () => lines.push('else'));
            substack(b, 'SUBSTACK2');
            lines.push('end if');
        },
        'control_repeat': (b) => {
            const name = LOOP_NAMES[depth % LOOP_NAMES.length] + (depth >= LOOP_NAMES.length ? depth : '');
            loops.add(name);
            depth++;
            block(b, `for ${name} = 1 to ${ex(b.inputs.TIMES)} do`, 'SUBSTACK');
            depth--;
            lines.push('end for');
        },
        'control_forever': (b) => {
            block(b, 'while true do', 'SUBSTACK');
            lines.push('end while');
        },
        'control_repeat_until': (b) => {
            block(b, `while not (${ex(b.inputs.CONDITION)}) do`, 'SUBSTACK');
            lines.push('end while');
        },
        'control_wait': () => lines.push('// wait'),
        'control_stop': () => lines.push('// stop'),
        'procedures_call': (b) => {
            const ids = JSON.parse(b.mutation.argumentids || '[]');
            lines.push(`${ident(b.mutation.proccode)}(${ids.map((id) => ex(b.inputs[id])).join(', ')})`);
        },
    };
    const statement = (b) => {
        b.inputs = b.inputs || {};
        return (handlers[b.opcode] || (() => note(b.opcode)))(b);
    };

    const tops = Object.entries(blocks).filter(([, b]) => b.topLevel);
    const defs = [];
    const mains = [];
    tops.forEach(([id, b]) => {
        if (b.opcode === 'procedures_definition') {
            defs.push(b);
        } else if (b.opcode === 'event_whenflagclicked') {
            mains.push(id);
        }
    });
    if (!mains.length) {
        const first = tops.find(([, b]) => /^event_/.test(b.opcode));
        if (first) {
            mains.push(first[0]);
        }
    }
    if (tops.length > mains.length + defs.length) {
        warnings.push(t('importscratchscripts'));
    }
    defs.forEach((d) => {
        const proto = blocks[d.inputs.custom_block[1]];
        const names = JSON.parse(proto.mutation.argumentnames || '[]');
        lines.push(`function ${ident(proto.mutation.proccode)}(${names.map(ident).join(', ')})`);
        body(d.next);
        lines.push('end function');
    });
    mains.forEach((id) => body(blocks[id].next));
    // The types are a guess: initial variable values, text when a text is stored, real for fractions/math.
    const typeOf = (name) => {
        const all = assigned.get(name) || [];
        const init = initialVals.get(name);
        if (all.some((v) => /"/.test(v) || / & /.test(v)) ||
            (typeof init === 'string' && init.trim() !== '' && !Number.isFinite(Number(init)))) {
            return 'string';
        }
        if (all.length && all.every((v) => /^(true|false|not\b|\(.*(<|>|==|!=|and|or).*\))$/.test(v.trim()))) {
            return 'boolean';
        }
        if (typeof init === 'boolean') {
            return 'boolean';
        }
        const initReal = (typeof init === 'number' && !Number.isInteger(init)) ||
            (typeof init === 'string' && /^\s*-?\d+\.\d+\s*$/.test(init));
        return initReal || all.some((v) => /\/|\d\.\d|sqrt|sin|cos|tan|log|exp/.test(v)) ? 'real' : 'integer';
    };
    const decl = [...vars].map((n) => `${typeOf(n)} ${n}`);
    if (usesAnswer && !vars.has('answer')) {
        decl.push('integer answer');
    }
    loops.forEach((n) => decl.push(`integer ${n}`));
    return {code: [...decl, ...lines].join('\n'), warnings};
};

/**
 * A Scratch project as an algorithm.
 *
 * @param {Uint8Array|string} input a .sb3 file (bytes) or the text of project.json
 * @param {{name: string}} [opts]
 * @returns {Promise<{program: Object, blocks: number, warnings: string[]}>}
 */
export const importScratch = async(input, opts = {}) => {
    let text = input;
    if (typeof input !== 'string') {
        text = new TextDecoder().decode(await unzipEntry(input, 'project.json'));
    }
    let project = null;
    try {
        project = JSON.parse(text);
    } catch (e) {
        throw new Error(t('importnoscratch'));
    }
    const {code, warnings} = scratchToPseudo(project, opts);
    const result = importPseudocode(code, opts);
    if (!result.blocks) {
        throw new Error(t('importnoscratch'));
    }
    return {program: result.program, blocks: result.blocks, warnings: [...warnings, ...result.warnings.map((w) => w.text)]};
};
