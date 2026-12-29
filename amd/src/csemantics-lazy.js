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
 * The meaning of C-family code that differs from the flowchart: whole-number division, numbers as conditions, characters
 * as numbers, printf formats. Works on the blocks made by codeimport_c-lazy. An expression without an exact counterpart
 * is never left as it is: its statement becomes a comment and is reported.
 *
 * @module tiny_algorithm/csemantics-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {parseExpr, splitCaseValues} from './expr';
import {childLists, createBlock, walk} from './model';

/** Types of the results of the built-in functions; 'same' is the type of the first argument. */
const RESULTS = Object.assign(Object.create(null), {
    abs: 'same', sqrt: 'Real', sin: 'Real', cos: 'Real', tan: 'Real', arcsin: 'Real', arccos: 'Real', arctan: 'Real',
    log: 'Real', log10: 'Real', exp: 'Real', floor: 'Real', ceiling: 'Real', round: 'Real', 'int': 'Integer',
    len: 'Integer', size: 'Integer', tofixed: 'String', 'char': 'String', tochar: 'String', tocode: 'Integer',
    tointeger: 'Integer', toreal: 'Real', tostring: 'String', random: 'Integer', pi: 'Real',
});

const NUMBERS = ['Integer', 'Real'];
const SIGNS = {'==': '=', '!=': '<>', '&&': 'and', '||': 'or', '%': 'mod'};
const LEVELS = {'||': 1, '&&': 2, '==': 4, '!=': 4, '<': 4, '<=': 4, '>': 4, '>=': 4, '&': 5, '+': 6, '-': 6, '*': 7, '/': 7,
    '%': 7, '^': 9};
const COMPARES = ['==', '!=', '<', '<=', '>', '>='];

/** Code with no exact counterpart in a flowchart. */
export class Unsupported extends Error {}

const call = (name, ...args) => ({k: 'call', name, args});
const levelOf = (n) => {
    if (n.k === 'bin') {
        return LEVELS[n.op];
    }
    return n.k === 'un' ? {'!': 3}[n.op] || 8 : 10;
};

/**
 * An expression tree as text, with only the parentheses it needs.
 *
 * @param {Object} n
 * @returns {string}
 */
export const unparse = (n) => {
    const at = (x, level) => (levelOf(x) < level ? `(${unparse(x)})` : unparse(x));
    switch (n.k) {
        case 'num': return n.int || String(n.v).includes('.') ? String(n.v) : `${n.v}.0`;
        case 'str': return JSON.stringify(n.v);
        case 'bool': return String(n.v);
        case 'var': return n.name;
        case 'fld': return `${unparse(n.e)}.${n.name}`;
        case 'idx': return `${n.name}[${unparse(n.index)}${n.index2 ? `, ${unparse(n.index2)}` : ''}]`;
        case 'call': return `${n.name}(${n.args.map(unparse).join(', ')})`;
        case 'un': return n.op === '!' ? `not ${at(n.e, 4)}` : `${n.op}${at(n.e, 9)}`;
        default: {
            const level = LEVELS[n.op];
            return `${at(n.l, n.op === '^' ? 10 : level)} ${SIGNS[n.op] || n.op} ${at(n.r, level + 1)}`;
        }
    }
};

/** The types of the names in one function, and the rewriting of its expressions. */
class Scope {
    /**
     * Collect the names a function declares.
     *
     * @param {Object} fn function of the algorithm
     * @param {Map<string, ?string>} functions return types by lower-case name
     * @param {Object} opts
     * @param {boolean} opts.plainC the code is C, where text is never joined with +
     * @param {function(Object): boolean} opts.isText whether a declare block or a parameter holds a text of C
     */
    constructor(fn, functions, {plainC, isText}) {
        this.functions = functions;
        this.plainC = plainC;
        this.names = new Map();
        fn.params.forEach((p) => this.names.set(p.name.toLowerCase(), {type: p.type, array: Boolean(p.array), text: isText(p)}));
        walk(fn.body, (b) => {
            if (b.type === 'declare') {
                b.name.split(',').forEach((name) => this.names.set(name.trim().toLowerCase(),
                    {type: b.varType, array: Boolean(String(b.size || '').trim()), text: isText(b)}));
            }
        });
    }

    /**
     * Rewrite a tree: the new tree and its type.
     *
     * @param {Object} n
     * @returns {Array} [tree, type]
     */
    visit(n) {
        switch (n.k) {
            case 'num': return [n, n.int ? 'Integer' : 'Real'];
            case 'str': return [n, 'String'];
            case 'bool': return [n, 'Boolean'];
            case 'var': return [n, this.find(n.name).type];
            case 'idx': return this.visitIndex(n);
            case 'call': return this.visitCall(n);
            case 'un': return n.op === '!' ? this.negate(n.e) : this.visitSign(n);
            case 'bin': return this.visitBinary(n);
            default: throw new Unsupported();
        }
    }

    find(name) {
        const known = this.names.get(name.toLowerCase());
        if (!known) {
            throw new Unsupported();
        }
        return known;
    }

    visitIndex(n) {
        const {type, array} = this.find(n.name);
        const index = this.whole(n.index);
        if (!array) {
            if (type !== 'String' || n.index2) {
                throw new Unsupported();
            }
            return [call('Char', {k: 'var', name: n.name}, index), 'String'];
        }
        return [{...n, index, ...(n.index2 ? {index2: this.whole(n.index2)} : {})}, type];
    }

    visitSign(n) {
        const [e, type] = this.number(n.e);
        return [{...n, e}, type];
    }

    visitCall(n) {
        const name = n.name.toLowerCase();
        if (name === '__code' || name === '__char') {
            const [e, type] = this.visit(n.args[0]);
            const wanted = name === '__code' ? 'Integer' : 'String';
            if (type === wanted) {
                return [e, type];
            }
            if (type !== (wanted === 'Integer' ? 'String' : 'Integer')) {
                throw new Unsupported();
            }
            return [call(wanted === 'Integer' ? 'ToCode' : 'ToChar', e), wanted];
        }
        if (this.functions.has(name)) {
            const fn = this.functions.get(name);
            if (fn.params.length !== n.args.length) {
                throw new Unsupported();
            }
            // An array goes to a function by its name.
            return [{...n, args: n.args.map((a, i) => (fn.params[i].array ? a : this.as(a, fn.params[i].type)))}, fn.returnType];
        }
        if (!(name in RESULTS)) {
            throw new Unsupported();
        }
        if (this.plainC && (name === 'tointeger' || name === 'toreal')) {
            return [{...n, args: [this.number(n.args[0])[0]]}, RESULTS[name]];
        }
        const parts = n.args.map((a) => (a.k === 'var' && /^(len|size)$/.test(name) ? [a, null] : this.visit(a)));
        return [{...n, args: parts.map((p) => p[0])}, RESULTS[name] === 'same' ? parts[0]?.[1] : RESULTS[name]];
    }

    visitBinary(n) {
        if (n.op === '&&' || n.op === '||') {
            return [{...n, l: this.condition(n.l), r: this.condition(n.r)}, 'Boolean'];
        }
        if (n.op === '&') {
            return [{...n, l: this.visit(n.l)[0], r: this.visit(n.r)[0]}, 'String'];
        }
        let [l, lt] = this.visit(n.l);
        let [r, rt] = this.visit(n.r);
        const text = lt === 'String' && rt === 'String';
        if (COMPARES.includes(n.op)) {
            if (lt !== rt && (lt === 'Boolean' || rt === 'Boolean')) {
                throw new Unsupported();
            }
            if (lt !== rt && !text) {
                [l, lt] = this.toNumber(l, lt);
                [r, rt] = this.toNumber(r, rt);
            }
            return [{...n, l, r}, 'Boolean'];
        }
        if (n.op === '+' && !this.plainC && (lt === 'String' || rt === 'String')) {
            return [{...n, l, r}, 'String'];
        }
        [l, lt] = this.toNumber(l, lt);
        [r, rt] = this.toNumber(r, rt);
        const type = lt === 'Integer' && rt === 'Integer' && n.op !== '^' ? 'Integer' : 'Real';
        const made = {...n, l, r};
        // Whole numbers are divided without the rest.
        return [n.op === '/' && type === 'Integer' ? {...call('ToInteger', made), division: made} : made, type];
    }

    /**
     * A value used as a number: a character is its code.
     *
     * @param {Object} n
     * @param {?string} type
     * @returns {Array} [tree, type]
     */
    toNumber(n, type) {
        if (type === 'String') {
            // A text is no number: text + 3 is a pointer into it.
            const text = (n.k === 'str' && n.v.length !== 1) || (/^(var|idx)$/.test(n.k) && this.find(n.name).text);
            return text ? this.fail() : [call('ToCode', n), 'Integer'];
        }
        return NUMBERS.includes(type) ? [n, type] : this.fail();
    }

    fail() {
        throw new Unsupported();
    }

    number(n) {
        return this.toNumber(...this.visit(n));
    }

    whole(n) {
        const [e, type] = this.number(n);
        return type === 'Integer' ? e : this.fail();
    }

    /**
     * A tree as a condition: a number is true when it is not zero.
     *
     * @param {Object} n
     * @returns {Object}
     */
    condition(n) {
        const [e, type] = this.visit(n);
        return type === 'Boolean' ? e : {k: 'bin', op: '!=', l: this.toNumber(e, type)[0], r: {k: 'num', v: 0, 'int': true}};
    }

    negate(n) {
        const [e, type] = this.visit(n);
        return type === 'Boolean' ? [{k: 'un', op: '!', e}, 'Boolean'] :
            [{k: 'bin', op: '==', l: this.toNumber(e, type)[0], r: {k: 'num', v: 0, 'int': true}}, 'Boolean'];
    }

    /**
     * A tree as a value of a type (assignment, return, argument).
     *
     * @param {Object} n
     * @param {?string} type
     * @returns {Object}
     */
    as(n, type) {
        const [e, from] = this.visit(n);
        if (type === 'Boolean') {
            return this.condition(n);
        }
        if (type === 'String' && from === 'Integer') {
            return call('ToChar', e);
        }
        if (type === 'String') {
            return from === 'String' ? e : this.fail();
        }
        return this.toNumber(e, from)[0];
    }

    /**
     * Rewrite the text of an expression; it stays as it was written when its meaning is the same.
     *
     * @param {string} src
     * @param {function(Object): Object} change
     * @returns {string}
     */
    text(src, change) {
        const tree = parseExpr(src);
        const made = unparse(change(tree));
        return made === unparse(tree) ? src : made;
    }
}

/**
 * A comparison kept in a whole number (int ok = a > b) or returned as one: a decision with 1 and 0.
 *
 * @param {Object} b assign or return block
 * @param {Scope} scope
 * @param {?string} type the type the value must have
 * @returns {?Object} null when the value is not true/false or the type is
 */
const asDecision = (b, scope, type) => {
    if (!NUMBERS.includes(type) || scope.visit(parseExpr(b.expr))[1] !== 'Boolean') {
        return null;
    }
    const branch = (expr) => [createBlock(b.type, {...(b.type === 'assign' ? {target: b.target} : {}), expr})];
    return createBlock('if', {cond: scope.text(b.expr, (n) => scope.condition(n)), then: branch('1'), 'else': branch('0')});
};

/**
 * Rewrite the expressions of one block (not of the blocks inside it).
 *
 * @param {Object} b
 * @param {Scope} scope
 * @param {Object} fn the function of the block
 * @returns {Object} the block, or the one that takes its place
 */
// eslint-disable-next-line complexity
const rewriteBlock = (b, scope, fn) => {
    const whole = (src) => scope.text(src, (n) => scope.whole(n));
    switch (b.type) {
        case 'declare':
            ['size', 'size2'].filter((k) => String(b[k] || '').trim()).forEach((k) => {
                b[k] = whole(b[k]);
            });
            return b;
        case 'input':
        case 'assign': {
            const target = parseExpr(b.target);
            const known = target.k === 'var' || target.k === 'idx' ? scope.find(target.name) : scope.fail();
            if (known.array !== (target.k === 'idx')) {
                throw new Unsupported();
            }
            b.target = scope.text(b.target, (n) => scope.visit(n)[0]);
            if (b.type === 'input') {
                return b;
            }
            const decision = asDecision(b, scope, known.type);
            // The variable is a whole number, so it cuts the rest of a division itself.
            b.expr = decision ? b.expr : scope.text(b.expr, (n) => {
                const made = scope.as(n, known.type);
                return known.type === 'Integer' && made.division ? made.division : made;
            });
            return decision || b;
        }
        case 'return': {
            if (!b.expr) {
                return b;
            }
            const decision = asDecision(b, scope, fn.returnType);
            b.expr = decision ? b.expr : scope.text(b.expr, (n) => {
                const made = scope.as(n, fn.returnType);
                return fn.returnType === 'Integer' && scope.visit(n)[1] === 'Real' ? call('ToInteger', made) : made;
            });
            return decision || b;
        }
        case 'output':
            b.expr = scope.text(b.expr, (n) => scope.visit(n)[0]);
            return b;
        case 'call':
            // The result of a call that stands alone is not used; a built-in function alone does nothing.
            if (!scope.functions.has(parseExpr(b.expr).name?.toLowerCase())) {
                throw new Unsupported();
            }
            b.expr = scope.text(b.expr, (n) => scope.visit(n)[0]);
            return b;
        case 'if':
        case 'while':
        case 'dowhile':
            b.cond = scope.text(b.cond, (n) => scope.condition(n));
            return b;
        case 'for':
            ['start', 'end', 'step'].forEach((k) => {
                b[k] = whole(b[k]);
            });
            return b;
        case 'switch':
            b.expr = scope.text(b.expr, (n) => scope.visit(n)[0]);
            b.cases.forEach((c) => {
                c.value = splitCaseValues(c.value).map((v) => scope.text(v, (n) => scope.visit(n)[0])).join(', ');
            });
            return b;
        default:
            return b;
    }
};

/**
 * Give the blocks of a program the meaning they have in the code.
 *
 * @param {Object} program changed in place
 * @param {Object} opts
 * @param {boolean} opts.plainC the code is C (not C++, Java or C#)
 * @param {function(Object): boolean} opts.isText whether a declare block or a parameter holds a text of C
 * @param {function(Object): void} opts.report told about every block whose code has no exact counterpart
 * @param {function(Object): Object} opts.comment the comment that takes the place of such a block
 */
export const applySemantics = (program, {plainC, isText, report, comment}) => {
    const functions = new Map(program.functions.slice(1).map((f) => [f.name.toLowerCase(), f]));
    program.functions.forEach((fn) => {
        const scope = new Scope(fn, functions, {plainC, isText});
        const visitList = (list) => list.forEach((b, i) => {
            childLists(b).forEach(([, inner]) => visitList(inner));
            try {
                const made = rewriteBlock(b, scope, fn);
                if (made !== b) {
                    if (b.line !== undefined) {
                        walk([made], (x) => {
                            x.line = b.line;
                        });
                    }
                    list[i] = made;
                }
            } catch (e) {
                report(b);
                // A decision or a loop keeps its place: its blocks are still worth seeing.
                if (!childLists(b).length) {
                    list[i] = comment(b);
                }
            }
        });
        visitList(fn.body);
    });
};
