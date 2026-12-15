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
 * Generator based interpreter. Yields events so a UI can step / animate it.
 *
 * Events: {event:'step', id}, {event:'output', text}, {event:'input', name, type}
 * (the consumer passes the entered string back through next()), {event:'done'}.
 *
 * @module tiny_algorithm/interpreter
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {parseExpr, splitCaseValues} from './expr';
import {AlgorithmError} from './strings';

const RETURN = Symbol('return');
const BREAK = Symbol('break');
const CONTINUE = Symbol('continue');

/** Most elements an array or a matrix may have (the PHP interpreter of qtype_algorithm has the same limit). */
export const MAX_ARRAY_SIZE = 100000;

/** Most nested calls of user functions below the main one (deeper recursion stops with an error, in PHP too). */
export const MAX_CALL_DEPTH = 200;

/** Most characters the output may have (the PHP interpreter has the same limit). */
export const MAX_OUTPUT = 100000;

/** Most characters a string may have (the PHP interpreter has the same limit). */
export const MAX_STRING = 100000;

/**
 * Most array elements the calls running at the same time may hold together (the PHP interpreter has the same limit).
 * Each row of a matrix also counts, as ROW_CELLS elements.
 */
export const MAX_CELLS = 1000000;

/** Elements a row of a matrix counts as (a row costs more memory than one element), as in PHP. */
export const ROW_CELLS = 10;

/** Declaring an array costs one more step for every this many elements (as in PHP). */
export const CELLS_PER_STEP = 20;

/** Seed of Random in tests and grading, so the same algorithm always gets the same numbers (as in PHP). */
export const RANDOM_SEED = 20261110;

const MODULUS = 2147483647;

/**
 * Random numbers from a seed (Park-Miller): every value stays below 2^53, so PHP computes exactly the same numbers.
 *
 * @param {number} seed
 * @returns {function(): number} the next number, at least 0 and less than 1
 */
const seededRandom = (seed) => {
    let s = Math.abs(Math.trunc(seed)) % MODULUS || 1;
    return () => {
        s = (s * 48271) % MODULUS;
        return s / MODULUS;
    };
};

/**
 * Flowgorithm ToFixed(x, n): the number as text with n decimals (rounded as Round does, the same in PHP).
 *
 * @param {*} x number
 * @param {*} n decimals (0 to 20)
 * @returns {string}
 */
const toFixed = (x, n) => {
    const k = Math.min(20, Math.max(0, Math.trunc(Number(n)) || 0));
    const p = Math.pow(10, k);
    const v = Math.round(Number(x) * p) / p;
    if (!Number.isFinite(v) || Math.abs(v) >= 1e21) {
        return String(v);
    }
    const text = v.toFixed(k);
    return text.startsWith('-') && Number(text) === 0 ? text.slice(1) : text;
};

const BUILTINS = {
    abs: Math.abs, sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan,
    arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, log10: Math.log10,
    log: Math.log, exp: Math.exp, floor: Math.floor, ceiling: Math.ceil, round: Math.round,
    'int': Math.trunc, sign: Math.sign, sgn: Math.sign,
    len: (s) => (Array.isArray(s) ? s.length : String(s).length),
    size: (s) => (Array.isArray(s) ? s.length : String(s).length),
    tofixed: toFixed,
    // Flowgorithm Char(s, i): character at index i (0-based). Char(n) with one argument is kept for older diagrams.
    'char': (s, i) => {
        if (i === undefined) {
            return String.fromCharCode(s);
        }
        const text = String(s);
        const k = Number(i);
        if (!Number.isInteger(k) || k < 0 || k >= text.length) {
            throw new AlgorithmError('charindex', {index: String(i), text});
        }
        return text[k];
    },
    tochar: (n) => String.fromCharCode(n),
    tocode: (s) => {
        if (String(s) === '') {
            throw new AlgorithmError('tocodeempty');
        }
        return String(s).charCodeAt(0);
    },
    toint: (v) => Math.trunc(Number(v)),
    tointeger: (v) => Math.trunc(Number(v)),
    toreal: Number,
    tostring: String,
    isnumeric: (s) => s !== '' && !isNaN(Number(s)),
    pi: () => Math.PI,
};

const INTEGER_TEXT = /^[+-]?\d+$/;
const REAL_TEXT = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

/**
 * The value of a typed input line: only a whole number for Integer, a number for Real, true or false for Boolean.
 *
 * @param {string} text the line
 * @param {string} type type of the variable
 * @returns {*}
 */
export const parseInputValue = (text, type) => {
    const t = String(text).trim();
    if (type === 'String') {
        return String(text);
    }
    const ok = type === 'Boolean' ? /^(true|false)$/i.test(t) : (type === 'Integer' ? INTEGER_TEXT : REAL_TEXT).test(t);
    if (!ok) {
        throw new AlgorithmError('invalidinput', {text: String(text), type});
    }
    return type === 'Boolean' ? t.toLowerCase() === 'true' : Number(t);
};

const badNumber = (value) => typeof value === 'boolean' || (typeof value === 'string' && isNaN(Number(value)));

const coerce = (type, value, name) => {
    switch (type) {
        case 'Integer':
            if (badNumber(value)) {
                throw new AlgorithmError('assigninteger', {value: String(value), name});
            }
            return Math.trunc(Number(value));
        case 'Real':
            if (badNumber(value)) {
                throw new AlgorithmError('assignreal', {value: String(value), name});
            }
            return Number(value);
        case 'Boolean':
            if (typeof value !== 'boolean') {
                throw new AlgorithmError('assignboolean', {value: String(value), name});
            }
            return value;
        default:
            return String(value);
    }
};

const defaultValue = (type) => ({Integer: 0, Real: 0, String: '', Boolean: false}[type]);

/**
 * The value of a variable, element or field that has not been given one yet, with strict initialization
 * (program.strictInit): reading it is an error (noinit). The watch panel shows it as ?.
 */
export const NO_VALUE = Object.freeze({toString: () => '?'});

/** Operators counted as comparisons by the array panel. */
const COMPARISONS = new Set(['<', '>', '<=', '>=', '==', '!=', '<>', '=']);

/** The basic types; a field of a record has one of them. */
export const BASIC_TYPES = ['Integer', 'Real', 'String', 'Boolean'];

/**
 * The value of a record: its type (the definition of the algorithm) and the values of its fields (by lower case name).
 * Records are values: an assignment, an argument and a parameter get a copy.
 */
export class Rec {
    /**
     * @param {Object} def {name, fields: [{name, type}]}
     * @param {Object} [values] values by lower case field name (defaults when left out)
     * @param {boolean} [empty] without values: the fields have no value yet (strict initialization)
     */
    constructor(def, values = null, empty = false) {
        this.def = def;
        this.values = Object.create(null);
        def.fields.forEach((f) => {
            const key = f.name.toLowerCase();
            if (values) {
                this.values[key] = values[key];
            } else {
                this.values[key] = empty ? NO_VALUE : defaultValue(f.type);
            }
        });
    }

    /** @returns {Rec} a copy */
    copy() {
        return new Rec(this.def, this.values);
    }
}

/**
 * A value as the output writes it: a fraction rounded to 10 decimals, a record as Type(field = value, ...).
 *
 * @param {*} v value
 * @returns {string}
 */
const fmt = (v) => {
    if (v instanceof Rec) {
        return `${v.def.name}(${v.def.fields.map((f) => `${f.name} = ${fmt(v.values[f.name.toLowerCase()])}`).join(', ')})`;
    }
    return typeof v === 'number' && !Number.isInteger(v) ? String(Math.round(v * 1e10) / 1e10) : String(v);
};

/**
 * The record types of an algorithm, checked: names of letters, digits and _, not a basic type, unique; at least one
 * field, each with a basic type and a unique name.
 *
 * @param {Object} program
 * @returns {Map<string, Object>} lower case name => definition
 */
export const recordTypes = (program) => {
    const types = new Map();
    const name = /^[A-Za-z_][A-Za-z0-9_]*$/;
    for (const def of Array.isArray(program.records) ? program.records : []) {
        const key = String(def && def.name).toLowerCase();
        const fields = Array.isArray(def && def.fields) ? def.fields : [];
        const keys = new Set(fields.map((f) => String(f.name).toLowerCase()));
        if (!name.test(String(def && def.name)) || BASIC_TYPES.some((t) => t.toLowerCase() === key) || types.has(key) ||
                !fields.length || keys.size !== fields.length ||
                fields.some((f) => !name.test(String(f.name)) || !BASIC_TYPES.includes(f.type))) {
            throw new AlgorithmError('badrecord', {name: String(def && def.name)});
        }
        types.set(key, {name: def.name, fields: fields.map((f) => ({name: f.name, type: f.type}))});
    }
    return types;
};

/**
 * A value as a function test shows it: arrays as [1, 2, 3], matrices as [[1, 2], [3, 4]].
 *
 * @param {*} v value
 * @returns {string}
 */
const show = (v) => (Array.isArray(v) ? `[${v.map(show).join(', ')}]` : fmt(v));

/**
 * A value for the watch panel and the trace table: a record as its text.
 *
 * @param {*} x value
 * @returns {*}
 */
const plain = (x) => (x instanceof Rec ? fmt(x) : x);

/**
 * Names declared by a declare block ("a, b, p" declares three variables).
 *
 * @param {Object} b declare block
 */
const declaredNames = (b) => String(b.name).split(',').map((s) => s.trim()).filter(Boolean);

/** Elements of an array (and rows and columns of a matrix) a step copies; the watch panel shows 12, the trace table 6. */
export const SNAPSHOT_ITEMS = 16;

/**
 * The start of an array; a shortened copy keeps the length of the whole array in fullLength, so the watch can still
 * say how long it is (setting length instead would make the browser reserve the whole array again).
 *
 * @param {Array} a array
 * @param {function(*): *} [f] copy of an element
 * @returns {Array}
 */
const head = (a, f = (x) => x) => {
    const copy = a.slice(0, SNAPSHOT_ITEMS).map(f);
    if (a.length > SNAPSHOT_ITEMS) {
        copy.fullLength = a.length;
    }
    return copy;
};

/**
 * Copy of the variables of a scope for the watch panel (arrays are copied so later steps cannot change them).
 * Only the start of a big array is copied, so a step does not slow down with the size of the arrays.
 *
 * @param {object} env variables of one function call
 * @returns {Array<{name: string, type: string, value: *}>}
 */
const snapshot = (env) => Object.values(env || {}).map((v) => ({
    name: v.name, type: v.type,
    value: Array.isArray(v.value) ? head(v.value, (x) => (Array.isArray(x) ? head(x, plain) : plain(x))) : plain(v.value),
}));

/** Most elements of an array (and rows of a matrix) the array panel gets with every step. */
export const ARRAY_VIEW_ITEMS = 200;

/** Most columns of a matrix the array panel gets. */
export const ARRAY_VIEW_COLUMNS = 50;

/**
 * Copies of the arrays and matrices of a scope for the array panel (tiny_algorithm/arrayview), up to
 * ARRAY_VIEW_ITEMS elements or rows and ARRAY_VIEW_COLUMNS columns each.
 *
 * @param {object} env variables of one function call
 * @returns {Array<{name: string, type: string, dims: number, length: number, value: Array}>}
 */
const arraysOf = (env) => Object.values(env || {}).filter((v) => Array.isArray(v.value)).map((v) => ({
    name: v.name, type: v.type, dims: v.dims || 1, length: v.value.length,
    value: v.value.slice(0, ARRAY_VIEW_ITEMS).map((x) => (Array.isArray(x) ? x.slice(0, ARRAY_VIEW_COLUMNS).map(plain) : cell(x))),
}));

/**
 * An element for the array panel: a record as {fields, values} (drawn as a row of a table), else as the watch shows it.
 *
 * @param {*} x value
 * @returns {*}
 */
const cell = (x) => (x instanceof Rec ? {fields: x.def.fields.map((f) => f.name),
    values: x.def.fields.map((f) => plain(x.values[f.name.toLowerCase()]))} : plain(x));

const hasText = (s) => s !== undefined && s !== null && String(s).trim() !== '';

/**
 * Break and Continue may only be inside a loop of their own function; checked before the algorithm starts.
 *
 * @param {Object} program program model
 */
const checkLoops = (program) => {
    const visit = (list, inLoop) => {
        for (const b of Array.isArray(list) ? list : []) {
            if ((b.type === 'break' || b.type === 'continue') && !inLoop) {
                throw new AlgorithmError('notinloop', {block: b.type === 'break' ? 'Break' : 'Continue'});
            }
            const loop = inLoop || ['for', 'while', 'dowhile'].includes(b.type);
            ['then', 'else', 'body', 'default'].forEach((k) => visit(b[k], loop));
            if (Array.isArray(b.cases)) {
                b.cases.forEach((c) => visit(c && c.body, loop));
            }
        }
    };
    program.functions.forEach((f) => visit(f.body, false));
};

/**
 * Run a program as a generator of events (step, output, input request, result of a call, end).
 *
 * @param {Object} program program model
 * @param {Object} options options
 * @param {number} [options.maxSteps] step limit
 * @param {string|null} [options.call] a call such as Sum(2, 3) to evaluate instead of running the main function
 * @param {number|null} [options.seed] seed of Random (tests and grading), null for really random numbers
 * @param {Object|null} [options.files] files to start with (name => text), else the files of the algorithm
 * @param {boolean} [options.track] for the array panel: every step (and the end) also has the arrays of the call
 *     (arrays) and the elements the block before it read and wrote (access: {name, i, j, kind: 'r' or 'w'})
 * @param {boolean} [options.calls] for the call tree: every call of a function is also an event
 *     {event: 'call', name, args (texts), depth} and its end {event: 'return', value (text or null)}
 */
export function* execute(program, {maxSteps = 1000000, call = null, seed = null, files = null, track = false,
    calls = false} = {}) {
    checkLoops(program);
    const cache = new Map();
    const ast = (s) => {
        if (!cache.has(s)) {
            cache.set(s, parseExpr(s));
        }
        return cache.get(s);
    };
    const funcs = new Map(program.functions.map((f) => [f.name.toLowerCase(), f]));
    const records = recordTypes(program);
    const recordOf = (type) => records.get(String(type).toLowerCase()) || null;
    // A value of a type: a record type gets a copy of a record of that type.
    const typed = (type, value, name) => {
        const def = recordOf(type);
        if (!def) {
            if (value instanceof Rec) {
                throw new AlgorithmError('recordvalue', {name, type: String(type)});
            }
            return coerce(type, value, name);
        }
        if (!(value instanceof Rec) || value.def.name.toLowerCase() !== def.name.toLowerCase()) {
            throw new AlgorithmError('assignrecord', {value: fmt(value), name, type: def.name});
        }
        return value.copy();
    };
    // Strict initialization: a declared variable, element or field has no value until it gets one.
    const strict = program.strictInit === true;
    const initial = (type) => {
        const def = recordOf(type);
        if (def) {
            return new Rec(def, null, strict);
        }
        return strict ? NO_VALUE : defaultValue(type);
    };
    let steps = 0;
    let depth = 0;
    let written = 0;
    // Array elements held by the variables declared in the calls running now.
    let cells = 0;
    let lastEnv = Object.create(null);
    // Elements of arrays read and written since the last step (only with track).
    let accesses = [];
    // For the array panel (only with track): comparisons, element reads and writes, and swaps since the start.
    const counts = {compares: 0, reads: 0, writes: 0, swaps: 0};
    // The last element written (its list, index and old value), to find a swap: the next write to the same list puts
    // the old value there and the first element got the old value of the second.
    let lastWrite = null;
    // Turtle graphics: the turtle starts at the centre and looks up (heading in degrees, counter-clockwise).
    const turtle = {x: 0, y: 0, heading: 90, color: 'black'};
    const turtleNumber = function* (text, env) {
        const v = yield* evalStr(text, env);
        const n = Number(v);
        if (typeof v === 'boolean' || Array.isArray(v) || !Number.isFinite(n)) {
            throw new AlgorithmError('invalidinput', {text: fmt(v), type: 'Real'});
        }
        return n;
    };
    // Files: the text of each file by name, the file open for reading (its lines and the next one) and for writing.
    const fs = new Map(Object.entries(files || program.files || {}).map(([k, v]) => [String(k), String(v)]));
    let readFile = null;
    let writeFile = null;
    // Random and EOF: functions that use the state of the run (the random numbers, the file open for reading).
    const stateCall = (lname, args) => {
        if (lname === 'random') {
            return Math.floor(random() * args[0]);
        }
        if (!readFile) {
            throw new AlgorithmError('noreadfile');
        }
        return readFile.pos >= readFile.lines.length;
    };
    let topArgs = [];
    // Calls running now, as the variables panel shows them: Main(), Fact(5), ...
    const stack = [];
    const argText = (v) => {
        if (Array.isArray(v)) {
            return '[…]';
        }
        return v instanceof Rec ? `${v.def.name}(…)` : fmt(v);
    };
    // Arrays written in the call of a function test ([1, 2]); their elements get the type of the parameter.
    const literals = new WeakSet();
    const random = seed === null ? Math.random : seededRandom(seed);

    const lookup = (env, name) => {
        const v = Object.hasOwn(env, name.toLowerCase()) ? env[name.toLowerCase()] : null;
        if (!v) {
            throw new AlgorithmError('notdeclared', {name});
        }
        return v;
    };

    /**
     * Element of an array a[i] or a matrix a[i, j]: the variable, the list that holds the element and its index.
     *
     * @param {Object} n idx node
     * @param {Object} env environment
     * @param {string} kind r (read) or w (written), for the array panel
     */
    const arrayIndex = function* (n, env, kind = 'r') {
        const v = lookup(env, n.name);
        if (!Array.isArray(v.value)) {
            throw new AlgorithmError('notarray', {name: n.name});
        }
        const dims = v.dims || 1;
        if ((n.index2 ? 2 : 1) !== dims) {
            throw new AlgorithmError('dimensions', {name: n.name, count: String(dims)});
        }
        const i = yield* evalNode(n.index, env);
        if (i < 0 || i >= v.value.length) {
            throw new AlgorithmError('indexrange', {index: String(i), name: n.name});
        }
        if (!n.index2) {
            if (track) {
                accesses.push({name: v.name, i, kind});
                counts[kind === 'w' ? 'writes' : 'reads']++;
            }
            return [v, v.value, i, String(i)];
        }
        const j = yield* evalNode(n.index2, env);
        const row = v.value[i];
        if (!Array.isArray(row)) {
            throw new AlgorithmError('indexrange', {index: String(i), name: n.name}); // An index that is not a whole number.
        }
        if (j < 0 || j >= row.length) {
            throw new AlgorithmError('indexrange', {index: String(j), name: n.name});
        }
        if (track) {
            accesses.push({name: v.name, i, j, kind});
            counts[kind === 'w' ? 'writes' : 'reads']++;
        }
        return [v, row, j, `${i}, ${j}`];
    };

    const divide = (op, l, r) => {
        if (r === 0) {
            throw new AlgorithmError('divzero');
        }
        return op === '/' ? l / r : l % r;
    };

    const text = (s) => {
        if (s.length > MAX_STRING) {
            throw new AlgorithmError('stringlimit', {max: String(MAX_STRING)});
        }
        return s;
    };

    // eslint-disable-next-line complexity
    const binary = (op, l, r) => {
        // A record only joins a text (& or + with a string).
        if ((l instanceof Rec || r instanceof Rec) && op !== '&' && !(op === '+' && (typeof l === 'string' ||
                typeof r === 'string'))) {
            throw new AlgorithmError('recordop', {op});
        }
        switch (op) {
            case '+': return typeof l === 'string' || typeof r === 'string' ? text(fmt(l) + fmt(r)) : l + r;
            case '&': return text(fmt(l) + fmt(r));
            case '-': return l - r;
            case '*': return l * r;
            case '/':
            case '%': return divide(op, l, r);
            case '^': return Math.pow(l, r);
            case '==': return l === r;
            case '!=': return l !== r;
            case '<': return l < r;
            case '<=': return l <= r;
            case '>': return l > r;
            case '>=': return l >= r;
            default: throw new AlgorithmError('badoperator', {op});
        }
    };

    /**
     * Value of a variable; Pi without a variable of that name is the number pi (as in Flowgorithm).
     *
     * @param {Object} env environment
     * @param {string} name variable name
     * @returns {*}
     */
    const readVar = (env, name) => {
        if (name.toLowerCase() === 'pi' && !Object.hasOwn(env, 'pi')) {
            return Math.PI;
        }
        const v = lookup(env, name);
        if (v.value === NO_VALUE) {
            throw new AlgorithmError('noinit', {name: v.name});
        }
        return v.value;
    };

    /**
     * The value of an element a[i] or m[i, j] (kept out of evalNode, whose frame must stay small for deep recursion).
     *
     * @param {Object} n idx node
     * @param {Object} env environment
     */
    function* readElement(n, env) {
        const [, list, i, at] = yield* arrayIndex(n, env);
        if (list[i] === NO_VALUE) {
            throw new AlgorithmError('noinitelement', {name: n.name, index: at});
        }
        return list[i];
    }

    /**
     * The value of a field p.x.
     *
     * @param {Object} n fld node
     * @param {Object} env environment
     */
    function* readField(n, env) {
        const [rec, key, field] = yield* fieldOf(n, env);
        if (rec.values[key] === NO_VALUE) {
            throw new AlgorithmError('noinitfield', {name: `${rec.def.name}.${field.name}`});
        }
        return rec.values[key];
    }

    /**
     * Values of a list of expressions (arguments of a call, items of an array).
     *
     * @param {Object[]} nodes AST nodes
     * @param {Object} env environment
     */
    function* evalList(nodes, env) {
        const values = [];
        for (const node of nodes) {
            values.push(yield* evalNode(node, env));
        }
        return values;
    }

    /**
     * Evaluate an expression node.
     *
     * @param {Object} n AST node
     * @param {Object} env environment
     */
    // eslint-disable-next-line complexity
    function* evalNode(n, env) {
        switch (n.k) {
            case 'num':
            case 'str':
            case 'bool':
                return n.v;
            case 'var':
                return readVar(env, n.name);
            case 'idx':
                return yield* readElement(n, env);
            case 'fld':
                return yield* readField(n, env);
            case 'un': {
                const e = yield* evalNode(n.e, env);
                if (e instanceof Rec && n.op !== '+') {
                    throw new AlgorithmError('recordop', {op: n.op});
                }
                if (n.op === '-') {
                    return -e;
                }
                return n.op === '!' ? !e : e;
            }
            case 'bin': {
                const l = yield* evalNode(n.l, env);
                if (n.op === '&&') {
                    return l ? Boolean(yield* evalNode(n.r, env)) : false;
                }
                if (n.op === '||') {
                    return l ? true : Boolean(yield* evalNode(n.r, env));
                }
                if (track && COMPARISONS.has(n.op)) {
                    counts.compares++;
                }
                return binary(n.op, l, yield* evalNode(n.r, env));
            }
            case 'arr': {
                const items = yield* evalList(n.items, env);
                literals.add(items);
                return items;
            }
            case 'call': {
                const args = yield* evalList(n.args, env);
                const lname = n.name.toLowerCase();
                if (funcs.has(lname)) {
                    return yield* callFunction(funcs.get(lname), args);
                }
                if (lname === 'append') {
                    return append(n, args, env);
                }
                if (lname === 'random' || lname === 'eof') {
                    return stateCall(lname, args);
                }
                if (Object.hasOwn(BUILTINS, lname)) {
                    if (args.some((a) => a instanceof Rec)) {
                        throw new AlgorithmError('recordop', {op: n.name});
                    }
                    return BUILTINS[lname](...args);
                }
                throw new AlgorithmError('unknownfunction', {name: n.name});
            }
            default:
                throw new AlgorithmError('badexpression');
        }
    }
    const evalStr = (s, env) => evalNode(ast(s), env);

    /**
     * The record a field belongs to and the key of the field (p.x, a[i].x).
     *
     * @param {Object} n fld node
     * @param {Object} env environment
     * @returns {Array} [record, lower case field name, field definition]
     */
    function* fieldOf(n, env) {
        const rec = yield* evalNode(n.e, env);
        if (!(rec instanceof Rec)) {
            throw new AlgorithmError('notrecord', {name: n.e.name || ''});
        }
        const key = n.name.toLowerCase();
        const field = rec.def.fields.find((f) => f.name.toLowerCase() === key);
        if (!field) {
            throw new AlgorithmError('nofield', {name: n.name, record: rec.def.name});
        }
        return [rec, key, field];
    }

    /**
     * The type of an assignment target (a variable, an element or a field).
     *
     * @param {Object} t node
     * @param {Object} env environment
     * @returns {string}
     */
    function* targetType(t, env) {
        if (t.k === 'fld') {
            return (yield* fieldOf(t, env))[2].type;
        }
        return lookup(env, t.name).type;
    }

    /**
     * Store a value in a variable or array element.
     *
     * @param {string} targetStr assignment target
     * @param {*} value value to store
     * @param {Object} env environment
     */
    function* assign(targetStr, value, env) {
        const t = ast(targetStr);
        if (t.k === 'var') {
            const v = lookup(env, t.name);
            v.value = typed(v.type, value, t.name);
        } else if (t.k === 'idx') {
            const [v, list, i] = yield* arrayIndex(t, env, 'w');
            const old = list[i];
            list[i] = typed(v.type, value, t.name);
            if (track) {
                noteWrite(list, i, old);
            }
        } else if (t.k === 'fld') {
            const [rec, key, field] = yield* fieldOf(t, env);
            rec.values[key] = coerce(field.type, value, `${rec.def.name}.${field.name}`);
        } else {
            throw new AlgorithmError('badtarget');
        }
    }

    /**
     * Append(a, value): add an element at the end of the one-dimensional array a (a Declare block with the size 0 makes an
     * empty one). The value gets the type of the array; the array may not grow past the limits of a Declare block.
     *
     * @param {Object} n the call node
     * @param {Array} args evaluated arguments
     * @param {Object} env variables
     */
    const append = (n, args, env) => {
        const target = n.args[0];
        if (n.args.length !== 2) {
            throw new AlgorithmError('argcount', {name: n.name, count: '2'});
        }
        if (!target || target.k !== 'var') {
            throw new AlgorithmError('notarray', {name: n.name});
        }
        const v = lookup(env, target.name);
        if (v.dims !== 1 || !Array.isArray(v.value) || recordOf(v.type)) {
            throw new AlgorithmError('notarray', {name: target.name});
        }
        if (v.value.length + 1 > MAX_ARRAY_SIZE) {
            throw new AlgorithmError('arraysize', {size: String(v.value.length + 1), max: String(MAX_ARRAY_SIZE)});
        }
        cells += 1;
        if (cells > MAX_CELLS) {
            throw new AlgorithmError('memorylimit', {max: String(MAX_CELLS)});
        }
        v.cells = (v.cells || 0) + 1;
        v.value.push(typed(v.type, args[1], target.name));
        return undefined;
    };

    /**
     * Count a swap: this write to an element puts back the old value of the element written just before, which got the
     * old value of this one (t = a[j]; a[j] = a[j + 1]; a[j + 1] = t); equal values are not a swap.
     *
     * @param {Array} list the list of the element
     * @param {number} i its index
     * @param {*} old its value before the write
     */
    const noteWrite = (list, i, old) => {
        const w = lastWrite;
        if (w && w.list === list && w.i !== i && old !== w.old && list[i] === w.old && list[w.i] === old) {
            counts.swaps++;
            lastWrite = null;
            return;
        }
        lastWrite = {list, i, old};
    };

    /**
     * Count the elements of a new array (the old array of the same variable is freed) and the steps they cost.
     *
     * @param {?Object} old the variable the declaration replaces
     * @param {number} count elements of the new array
     */
    const reserve = (old, count) => {
        cells += count - (old && old.cells ? old.cells : 0);
        if (cells > MAX_CELLS) {
            throw new AlgorithmError('memorylimit', {max: String(MAX_CELLS)});
        }
        steps += Math.floor(count / CELLS_PER_STEP);
        if (steps > maxSteps) {
            throw new AlgorithmError('steplimit');
        }
    };

    /**
     * Free the arrays declared in a call that ends.
     *
     * @param {Object} env variables of the call
     */
    const release = (env) => {
        Object.values(env).forEach((v) => {
            cells -= v.cells || 0;
        });
    };

    const tick = (id, env) => {
        if (++steps > maxSteps) {
            throw new AlgorithmError('steplimit');
        }
        const ev = {event: 'step', id, vars: snapshot(env), stack: stack.slice()};
        if (track) {
            ev.arrays = arraysOf(env);
            ev.access = accesses;
            ev.counts = {...counts};
            accesses = [];
        }
        return ev;
    };

    /**
     * Evaluate the condition of a decision and tell the host which way it goes (the editor marks that branch).
     *
     * @param {Object} b if, while or do-while block
     * @param {Object} env environment
     */
    function* condition(b, env) {
        const taken = Boolean(yield* evalStr(b.cond, env));
        yield {event: 'branch', id: b.id, taken};
        return taken;
    }

    /**
     * Run a list of blocks in order.
     *
     * @param {Object[]} list blocks
     * @param {Object} env environment
     */
    function* runList(list, env) {
        for (const b of list) {
            const r = yield* runBlock(b, env);
            if (r) {
                return r;
            }
        }
        return null;
    }

    /**
     * Run an input block (asks the host for a value).
     *
     * @param {Object} b input block
     * @param {Object} env environment
     */
    function* runInput(b, env) {
        const t = ast(b.target);
        const type = yield* targetType(t, env);
        if (recordOf(type)) {
            throw new AlgorithmError('inputrecord', {name: b.target});
        }
        const text = yield {event: 'input', name: b.target, type};
        yield* assign(b.target, parseInputValue(text, type), env);
    }

    /**
     * Run a for loop block.
     *
     * @param {Object} b for block
     * @param {Object} env environment
     */
    function* runFor(b, env) {
        const start = yield* evalStr(b.start, env);
        const end = yield* evalStr(b.end, env);
        const step = hasText(b.step) ? yield* evalStr(b.step, env) : 1;
        if (step === 0) {
            throw new AlgorithmError('forstepzero');
        }
        if (!Object.hasOwn(env, b.variable.toLowerCase())) {
            env[b.variable.toLowerCase()] = {type: 'Integer', value: 0, name: b.variable};
        }
        for (let i = start; ; i += step) {
            const taken = step > 0 ? i <= end : i >= end;
            yield {event: 'branch', id: b.id, taken};
            if (!taken) {
                break;
            }
            env[b.variable.toLowerCase()].value = i;
            const r = yield* runList(b.body, env);
            if (r && r[0] === BREAK) {
                break;
            }
            if (r && r[0] !== CONTINUE) {
                return r;
            }
            yield tick(b.id, env);
        }
        return null;
    }

    /**
     * Run a block that uses files (kept out of runBlock, so a deep recursion does not need more stack).
     *
     * @param {Object} b block
     * @param {Object} env environment
     */
    function* runFile(b, env) {
        switch (b.type) {
            case 'open': {
                const name = fmt(yield* evalStr(b.file, env));
                if (b.mode === 'write' || b.mode === 'append') {
                    fs.set(name, b.mode === 'append' && fs.has(name) ? fs.get(name) : '');
                    writeFile = name;
                    yield {event: 'file', name, text: fs.get(name)};
                    break;
                }
                if (!fs.has(name)) {
                    throw new AlgorithmError('filenotfound', {name});
                }
                const lines = fs.get(name).split(/\r?\n/);
                if (lines[lines.length - 1] === '') {
                    lines.pop();
                }
                readFile = {name, lines, pos: 0};
                break;
            }
            case 'read': {
                if (!readFile) {
                    throw new AlgorithmError('noreadfile');
                }
                if (readFile.pos >= readFile.lines.length) {
                    throw new AlgorithmError('fileend', {name: readFile.name});
                }
                const decl = lookup(env, ast(b.target).name);
                yield* assign(b.target, parseInputValue(readFile.lines[readFile.pos++], decl.type), env);
                break;
            }
            case 'write': {
                if (writeFile === null) {
                    throw new AlgorithmError('nowritefile');
                }
                const text = fmt(yield* evalStr(b.expr, env)) + '\n';
                written += text.length;
                if (written > MAX_OUTPUT) {
                    throw new AlgorithmError('outputlimit', {max: String(MAX_OUTPUT)});
                }
                fs.set(writeFile, fs.get(writeFile) + text);
                yield {event: 'file', name: writeFile, text: fs.get(writeFile)};
                break;
            }
            default:
                // Close: the file open for writing, or the one for reading.
                if (b.mode === 'write') {
                    writeFile = null;
                } else {
                    readFile = null;
                }
        }
    }

    /**
     * Run a block of turtle graphics (kept out of runBlock, so a deep recursion does not need more stack).
     *
     * @param {Object} b block
     * @param {Object} env environment
     */
    function* runTurtle(b, env) {
        switch (b.type) {
            case 'forward': {
                const d = yield* turtleNumber(b.distance, env);
                const rad = turtle.heading * Math.PI / 180;
                const from = {x: turtle.x, y: turtle.y};
                turtle.x += d * Math.cos(rad);
                turtle.y += d * Math.sin(rad);
                yield {event: 'turtle', ...turtle, line: b.pen === 'up' ? null
                    : {x1: from.x, y1: from.y, x2: turtle.x, y2: turtle.y, color: turtle.color}};
                break;
            }
            case 'turn': {
                const a = yield* turtleNumber(b.angle, env);
                turtle.heading = (((turtle.heading + (b.rotate === 'left' ? a : -a)) % 360) + 360) % 360;
                yield {event: 'turtle', ...turtle};
                break;
            }
            case 'pen':
                turtle.color = String(b.color || 'black');
                yield {event: 'turtle', ...turtle};
                break;
            default:
                // Home and Clear: back to the centre, looking up (Clear also wipes the drawing).
                Object.assign(turtle, {x: 0, y: 0, heading: 90});
                yield {event: 'turtle', ...turtle, clear: b.type === 'clear'};
        }
    }

    /**
     * Run a Switch / Case block.
     *
     * @param {Object} b switch block
     * @param {Object} env environment
     */
    function* runSwitch(b, env) {
        const val = yield* evalStr(b.expr, env);
        const cases = Array.isArray(b.cases) ? b.cases : [];
        let matched = -1;
        for (let i = 0; i < cases.length && matched < 0; i++) {
            for (const part of splitCaseValues(cases[i].value)) {
                const cv = yield* evalStr(part, env);
                if (val === cv) {
                    matched = i;
                    break;
                }
            }
        }
        yield {event: 'branch', id: b.id, taken: matched >= 0, branch: matched >= 0 ? String(matched) : 'default'};
        return yield* runList(matched >= 0 ? cases[matched].body : (b.default || []), env);
    }

    /**
     * Run a single block.
     *
     * @param {Object} b block
     * @param {Object} env environment
     */
    // eslint-disable-next-line complexity
    function* runBlock(b, env) {
        yield tick(b.id, env);
        switch (b.type) {
            case 'declare': {
                // A second size makes a matrix (rows, columns).
                const size = hasText(b.size) ? yield* evalStr(b.size, env) : null;
                const size2 = size !== null && hasText(b.size2) ? yield* evalStr(b.size2, env) : null;
                // Each dimension is checked too: a matrix with no columns still makes its rows.
                if (size !== null && (Number(size) * (size2 === null ? 1 : Number(size2)) > MAX_ARRAY_SIZE ||
                        Number(size) > MAX_ARRAY_SIZE)) {
                    throw new AlgorithmError('arraysize', {size: size2 === null ? String(size) : `${size} x ${size2}`,
                        max: String(MAX_ARRAY_SIZE)});
                }
                if (hasText(b.varType) && !BASIC_TYPES.includes(b.varType) && !recordOf(b.varType)) {
                    throw new AlgorithmError('unknowntype', {type: String(b.varType)});
                }
                if (size2 !== null && recordOf(b.varType)) {
                    throw new AlgorithmError('recordmatrix', {type: String(b.varType)});
                }
                const row = () => Array.from({length: size2}, () => initial(b.varType));
                const length = (n) => (Number.isNaN(Number(n)) || Number(n) < 0 ? 0 : Math.trunc(Number(n)));
                const count = size === null ? 0 : length(size) * (size2 === null ? 1 : length(size2) + ROW_CELLS);
                for (const nm of declaredNames(b)) {
                    reserve(env[nm.toLowerCase()], count);
                    let value = initial(b.varType);
                    if (size !== null) {
                        value = Array.from({length: size}, () => (size2 === null ? initial(b.varType) : row()));
                    }
                    let dims = size === null ? 0 : 1;
                    if (size2 !== null) {
                        dims = 2;
                    }
                    env[nm.toLowerCase()] = {name: nm, type: b.varType, value, dims, cells: count};
                }
                break;
            }
            case 'assign':
                yield* assign(b.target, yield* evalStr(b.expr, env), env);
                break;
            case 'input':
                yield* runInput(b, env);
                break;
            case 'output': {
                const v = yield* evalStr(b.expr, env);
                const text = fmt(v) + (b.newline === false ? '' : '\n');
                written += text.length;
                if (written > MAX_OUTPUT) {
                    throw new AlgorithmError('outputlimit', {max: String(MAX_OUTPUT)});
                }
                yield {event: 'output', text};
                break;
            }
            case 'if':
                return yield* runList((yield* condition(b, env)) ? b.then : b.else, env);
            case 'switch':
                return yield* runSwitch(b, env);
            case 'while':
                while (yield* condition(b, env)) {
                    const r = yield* runList(b.body, env);
                    if (r && r[0] === BREAK) {
                        break;
                    }
                    if (r && r[0] !== CONTINUE) {
                        return r;
                    }
                    yield tick(b.id, env);
                }
                break;
            case 'dowhile': {
                let again = true;
                while (again) {
                    const r = yield* runList(b.body, env);
                    if (r && r[0] === BREAK) {
                        break;
                    }
                    if (r && r[0] !== CONTINUE) {
                        return r;
                    }
                    yield tick(b.id, env);
                    again = yield* condition(b, env);
                }
                break;
            }
            case 'for':
                return yield* runFor(b, env);
            case 'call':
                yield* evalStr(b.expr, env);
                break;
            case 'forward':
            case 'turn':
            case 'pen':
            case 'home':
            case 'clear':
                yield* runTurtle(b, env);
                break;
            case 'open':
            case 'read':
            case 'write':
            case 'close':
                yield* runFile(b, env);
                break;
            case 'return': {
                const value = hasText(b.expr) ? yield* evalStr(b.expr, env) : undefined;
                yield {event: 'branch', id: b.id, taken: true};
                return [RETURN, value];
            }
            case 'break':
            case 'continue':
                // The editor marks the line of the jump.
                yield {event: 'branch', id: b.id, taken: true};
                return [b.type === 'break' ? BREAK : CONTINUE];
            default:
                break;
        }
        return null;
    }

    /**
     * Check the shape of an array written in a test call and give its elements the type of the parameter.
     *
     * @param {Object} p parameter
     * @param {Array} value the array
     */
    const fromLiteral = (p, value) => {
        const rows = p.matrix ? value : [value];
        const width = p.matrix && rows.length ? rows[0].length : 0;
        let count = 0;
        for (const row of rows) {
            if (!Array.isArray(row) || (p.matrix && row.length !== width) || row.some((x) => Array.isArray(x))) {
                throw new AlgorithmError('argshape', {name: p.name});
            }
            count += row.length;
        }
        if (count > MAX_ARRAY_SIZE) {
            throw new AlgorithmError('arraysize', {size: String(count), max: String(MAX_ARRAY_SIZE)});
        }
        rows.forEach((row) => row.forEach((x, i) => {
            row[i] = coerce(p.type, x, p.name);
        }));
    };

    /**
     * Call a user function.
     *
     * @param {Object} fn function model
     * @param {Array} args argument values
     */
    function* callFunction(fn, args) {
        if (args.length !== fn.params.length) {
            throw new AlgorithmError('argcount', {name: fn.name, count: String(fn.params.length)});
        }
        if (depth > MAX_CALL_DEPTH) {
            throw new AlgorithmError('calldepth', {max: String(MAX_CALL_DEPTH)});
        }
        const env = Object.create(null);
        if (depth === 0) {
            topArgs = args;
        }
        fn.params.forEach((p, i) => {
            if (!p.array) {
                if (Array.isArray(args[i])) {
                    throw new AlgorithmError('argshape', {name: p.name});
                }
                env[p.name.toLowerCase()] = {name: p.name, type: p.type, value: typed(p.type, args[i], p.name)};
                return;
            }
            if (literals.has(args[i])) {
                fromLiteral(p, args[i]);
            }
            // An array or a matrix is passed by reference; its shape must match the parameter.
            const value = args[i];
            const dims = p.matrix ? 2 : 1;
            if (!Array.isArray(value)) {
                throw new AlgorithmError('notarray', {name: p.name});
            }
            if (value.length && Array.isArray(value[0]) !== (dims === 2)) {
                throw new AlgorithmError('dimensions', {name: p.name, count: String(dims)});
            }
            env[p.name.toLowerCase()] = {name: p.name, type: p.type, value, dims};
        });
        depth++;
        stack.push(`${fn.name}(${args.map(argText).join(', ')})`);
        let r;
        try {
            if (calls) {
                yield {event: 'call', name: fn.name, args: args.map(argText), depth,
                    vars: snapshot(env), stack: stack.slice()};
            }
            r = yield* runList(fn.body, env);
            if (calls) {
                yield {event: 'return', value: r && r[1] !== undefined ? argText(r[1]) : null,
                    vars: snapshot(env)};
            }
        } catch (e) {
            // A very deep recursion can fill the browser's own stack before the limit; it is the same error.
            if (e instanceof RangeError) {
                throw new AlgorithmError('calldepth', {max: String(MAX_CALL_DEPTH)});
            }
            throw e;
        } finally {
            depth--;
            stack.pop();
            release(env);
        }
        lastEnv = env; // The last function to finish is the main one.
        return r ? r[1] : undefined;
    }

    if (call !== null) {
        // A function test: evaluate the call (its arguments are values) and report what the function returns, then
        // the arrays written in the call as the function left them (a function may change them, e.g. sort them).
        const node = parseExpr(call, {literals: true});
        const value = yield* evalNode(node, Object.create(null));
        let text = value === undefined || value === null ? '' : show(value);
        const fn = node.k === 'call' ? funcs.get(node.name.toLowerCase()) : null;
        if (fn) {
            fn.params.forEach((p, i) => {
                if (p.array && node.args[i] && node.args[i].k === 'arr') {
                    text += `${text === '' ? '' : '\n'}${p.name} = ${show(topArgs[i])}`;
                }
            });
        }
        yield {event: 'result', text};
    } else {
        const main = funcs.get('main') || program.functions[0];
        yield* callFunction(main, []);
    }
    const tracked = track ? {arrays: arraysOf(lastEnv), access: accesses, counts: {...counts}} : {};
    yield {event: 'done', vars: snapshot(lastEnv), ...tracked};
}

/**
 * Synchronous convenience runner for tests/headless use.
 *
 * @param {object} program
 * @param {Array} inputs values returned for input blocks
 * @param {object} opts
 * @returns {string} console output
 */
export const runSync = (program, inputs = [], opts = {}) => {
    const q = [...inputs];
    const gen = execute(program, opts);
    let out = '';
    let res = gen.next();
    while (!res.done) {
        const ev = res.value;
        if (ev.event === 'output') {
            out += ev.text;
        }
        if (ev.event === 'input') {
            if (!q.length) {
                throw new Error('Input requested but none provided');
            }
            res = gen.next(String(q.shift()));
        } else {
            res = gen.next();
        }
    }
    return out;
};
