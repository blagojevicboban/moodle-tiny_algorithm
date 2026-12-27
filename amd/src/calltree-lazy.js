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
 * The call tree: every call of a function drawn as a node under the call that made it, while the algorithm runs or
 * steps. The running call is blue, the calls waiting for it light blue, a finished call shows the value it returned,
 * and a call made again with the same arguments (fib(2) in fib(5)) is amber, so repeated work is easy to see.
 *
 * @module tiny_algorithm/calltree-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {t} from './strings';
import {Watch} from './watch-lazy';

/** Most calls drawn as nodes; later calls are only counted. */
export const MAX_NODES = 200;

/** Height of one level of the tree and of a node, in SVG units. */
const LEVEL = 56;
const NODE_H = 24;

/** Width of one character of a label, and the space around a node, in SVG units. */
const CHAR_W = 7.2;
const GAP = 10;

const SVG = 'http://www.w3.org/2000/svg';

/**
 * Does a program have functions besides the main one (only then the call tree is offered)?
 *
 * @param {Object} program
 * @returns {boolean}
 */
export const usesCalls = (program) => Boolean(program && program.functions && program.functions.length > 1);

/**
 * The calls of a run as a tree, built from the call and return events of the interpreter (execute with calls).
 */
export class CallTreeModel {
    constructor() {
        this.reset();
    }

    /** No calls yet. */
    reset() {
        this.root = null;
        // The calls running now, the current one last (null for a call that is only counted).
        this.path = [];
        this.count = 0;
        this.hidden = 0;
        this.deepest = 0;
        this.keys = new Map();
    }

    /**
     * Take one event of the interpreter (other events are ignored).
     *
     * @param {Object} ev
     */
    apply(ev) {
        if (ev.event === 'call') {
            const key = `${ev.name.toLowerCase()}(${ev.args.join(', ')})`;
            const label = `${ev.name}(${ev.args.join(', ')})`;
            const isRoot = this.path.length === 0 && !this.root;
            if (!isRoot) {
                this.count++;
                this.keys.set(key, (this.keys.get(key) || 0) + 1);
            }
            this.deepest = Math.max(this.deepest, this.path.length);
            const parent = this.path.length ? this.path[this.path.length - 1] : null;
            if (!isRoot && (this.count > MAX_NODES || (this.path.length && !parent))) {
                this.hidden++;
                this.path.push(null);
                return;
            }
            const stack = Array.isArray(ev.stack) ? ev.stack : [...this.path.filter(Boolean).map((n) => n.label), label];
            const vars = Array.isArray(ev.vars) ? ev.vars : [];
            const node = {label, key, value: null, done: false, vars, stack, children: []};
            if (isRoot) {
                this.root = node;
            } else if (parent) {
                parent.children.push(node);
            }
            this.path.push(node);
        } else if (ev.event === 'step') {
            const cur = this.current;
            if (cur && Array.isArray(ev.vars)) {
                cur.vars = ev.vars;
            }
        } else if (ev.event === 'return') {
            const node = this.path.pop();
            if (node) {
                node.done = true;
                node.value = ev.value;
                if (Array.isArray(ev.vars)) {
                    node.vars = ev.vars;
                }
            }
        }
    }

    /** @returns {number} calls made again with arguments used before */
    get repeated() {
        let n = 0;
        this.keys.forEach((c) => {
            n += c - 1;
        });
        return n;
    }

    /**
     * Is this call made more than once with the same arguments?
     *
     * @param {Object} node
     * @returns {boolean}
     */
    isRepeated(node) {
        return (this.keys.get(node.key) || 0) > 1;
    }

    /** @returns {Object|null} the call running now */
    get current() {
        for (let i = this.path.length - 1; i >= 0; i--) {
            if (this.path[i]) {
                return this.path[i];
            }
        }
        return null;
    }
}

/**
 * The calls that remembering results (memoization) would not need: a call that is made again with the arguments of a call
 * that has already returned is answered from memory, so the calls it made are skipped.
 *
 * @param {Object} root root call of the tree
 * @returns {{hits: Set<Object>, saved: Set<Object>}} the calls answered from memory and the calls under them
 */
export const memoSkips = (root) => {
    const hits = new Set();
    const saved = new Set();
    const known = new Set();
    const mark = (node) => node.children.forEach((c) => {
        saved.add(c);
        mark(c);
    });
    const visit = (node) => {
        if (known.has(node.key)) {
            hits.add(node);
            mark(node);
            return;
        }
        node.children.forEach(visit);
        if (node.done) {
            known.add(node.key);
        }
    };
    if (root) {
        visit(root);
    }
    return {hits, saved};
};

/**
 * Place the nodes of a tree: the leaves side by side, each call centred above its calls.
 *
 * @param {Object} root
 * @param {number} slot width of one node
 * @returns {{nodes: Array<{node: Object, x: number, y: number, parent: ?Object}>, width: number, height: number}}
 */
export const layoutTree = (root, slot) => {
    const nodes = [];
    let next = 0;
    let levels = 0;
    const place = (node, level, parent) => {
        levels = Math.max(levels, level + 1);
        const item = {node, x: 0, y: level * LEVEL + NODE_H / 2 + 4, parent};
        nodes.push(item);
        if (!node.children.length) {
            item.x = next * slot + slot / 2;
            next++;
        } else {
            const kids = node.children.map((c) => place(c, level + 1, item));
            item.x = (kids[0].x + kids[kids.length - 1].x) / 2;
        }
        return item;
    };
    if (root) {
        place(root, 0, null);
    }
    return {nodes, width: Math.max(next, 1) * slot, height: levels * LEVEL};
};

const svg = (tag, attrs, text) => {
    const e = document.createElementNS(SVG, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, String(v)));
    if (text !== undefined) {
        e.textContent = text;
    }
    return e;
};

const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) {
        e.className = cls;
    }
    if (text !== undefined) {
        e.textContent = text;
    }
    return e;
};

export class CallTreeView {
    /**
     * @param {string|null} lang UI language code
     */
    constructor(lang = null) {
        this.lang = lang;
        this.model = new CallTreeModel();
        this.root = el('div', 'tiny_algorithm-calltree');
        this.summary = el('p', 'tiny_algorithm-calltree-summary');
        this.summary.setAttribute('aria-live', 'polite');
        this.scroller = el('div', 'tiny_algorithm-calltree-scroll');
        // A scrolling region takes the keyboard focus, so the tree can be scrolled with the arrow keys.
        this.scroller.tabIndex = 0;
        this.scroller.setAttribute('role', 'region');
        this.scroller.setAttribute('aria-label', t('calltree', null, lang));
        this.empty = el('p', 'tiny_algorithm-calltree-empty', t('calltreeempty', null, lang));
        this.inspector = el('div', 'tiny_algorithm-calltree-inspector');
        this.inspector.hidden = true;
        this.frameWatch = new Watch(lang);
        this.selected = null;
        // Remember results: the calls that memoization would skip are faded.
        this.memo = false;
        this.shown = new WeakMap();
        this.memoBox = el('label', 'tiny_algorithm-calltree-memo');
        this.memoCheck = el('input');
        this.memoCheck.type = 'checkbox';
        this.memoCheck.addEventListener('change', () => {
            this.memo = this.memoCheck.checked;
            this.draw();
        });
        this.memoBox.append(this.memoCheck, ' ', t('calltreememo', null, lang));
        this.reset();
    }

    /** No calls yet (before a run). */
    reset() {
        this.model.reset();
        this.selected = null;
        this.inspector.hidden = true;
        this.inspector.replaceChildren();
        this.frameWatch.clear();
        this.shown = new WeakMap();
        this.root.replaceChildren(this.empty);
    }

    /**
     * Take a call, step or return event; nothing is drawn until draw().
     *
     * @param {Object} ev
     */
    apply(ev) {
        this.model.apply(ev);
    }

    /**
     * Take an event of a run: calls, steps and returns update the tree; a step or the end draws it.
     *
     * @param {Object} ev
     */
    update(ev) {
        this.apply(ev);
        if (!ev.fast && (ev.event === 'step' || ev.event === 'done')) {
            this.draw();
        }
    }

    /**
     * Select or deselect a call node to inspect its local variables.
     *
     * @param {?Object} node
     */
    select(node) {
        this.selected = this.selected === node ? null : node;
        this.frameWatch.clear();
        this.draw();
    }

    /** Draw the frame inspector for the selected call node, if any. */
    drawInspector() {
        const n = this.selected;
        if (!n) {
            this.inspector.hidden = true;
            this.inspector.replaceChildren();
            return;
        }
        const head = el('div', 'tiny_algorithm-calltree-inspector-head');
        const title = n.done && n.value !== null ? `${n.label} = ${n.value}` : n.label;
        head.append(el('strong', '', title));
        const close = el('button', 'tiny_algorithm-calltree-close', '×');
        close.type = 'button';
        close.setAttribute('aria-label', t('close', null, this.lang));
        close.addEventListener('click', () => this.select(null));
        head.append(close);
        this.inspector.hidden = false;
        if (n.vars.length || n.stack.length > 1) {
            this.frameWatch.update(n.vars, n.stack);
            this.inspector.replaceChildren(head, this.frameWatch.root);
        } else {
            this.inspector.replaceChildren(head, el('p', 'tiny_algorithm-calltree-empty', '—'));
        }
    }

    /**
     * Build one interactive SVG node group for a call.
     *
     * @param {Object} item laid-out node
     * @param {Set<Object>} onPath active call stack nodes
     * @param {?Object} current currently running node
     * @param {Object} nav keyboard navigation context ({nodes, index, byNode})
     * @returns {SVGGElement}
     */
    nodeElement(item, onPath, current, nav) {
        const n = item.node;
        const classes = ['tiny_algorithm-calltree-node'];
        if (n === current) {
            classes.push('tiny_algorithm-calltree-current');
        } else if (onPath.has(n)) {
            classes.push('tiny_algorithm-calltree-waiting');
        } else if (n.done) {
            classes.push('tiny_algorithm-calltree-done');
        }
        if (item.parent && this.model.isRepeated(n)) {
            classes.push('tiny_algorithm-calltree-repeated');
        }
        if (this.skips && this.skips.saved.has(n)) {
            classes.push('tiny_algorithm-calltree-saved');
        } else if (this.skips && this.skips.hits.has(n)) {
            classes.push('tiny_algorithm-calltree-hit');
        }
        // A call drawn for the first time grows in; a call that has just returned pulses.
        const before = this.shown.get(n);
        if (!before) {
            classes.push('tiny_algorithm-calltree-new');
        } else if (n.done && !before.done) {
            classes.push('tiny_algorithm-calltree-returned');
        }
        this.shown.set(n, {done: n.done});
        if (n === this.selected) {
            classes.push('tiny_algorithm-calltree-selected');
        }
        const w = Math.max(n.label.length * CHAR_W + GAP, 30);
        const ariaLabel = n.done && n.value !== null ? `${n.label} = ${n.value}` : n.label;
        const g = svg('g', {'class': classes.join(' '), role: 'button', tabindex: '0',
            'aria-pressed': String(n === this.selected), 'aria-label': ariaLabel});
        g.append(svg('rect', {x: item.x - w / 2, y: item.y - NODE_H / 2, width: w, height: NODE_H, rx: 6}));
        g.append(svg('text', {x: item.x, y: item.y + 4, 'text-anchor': 'middle'}, n.label));
        if (n.done && n.value !== null) {
            g.append(svg('text', {x: item.x, y: item.y + NODE_H / 2 + 13, 'text-anchor': 'middle',
                'class': 'tiny_algorithm-calltree-value'}, `= ${n.value}`));
        }
        g.addEventListener('click', () => this.select(n));
        g.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.select(n);
            } else if (e.key === 'Escape' && this.selected) {
                e.preventDefault();
                this.select(null);
            } else {
                const target = this.keyTarget(e.key, item, nav);
                const elTarget = target ? nav.byNode.get(target) : null;
                if (elTarget) {
                    e.preventDefault();
                    elTarget.focus();
                }
            }
        });
        return g;
    }

    /**
     * Next call node to focus for an arrow/Home/End key.
     *
     * @param {string} key keyboard key
     * @param {Object} item laid-out node
     * @param {Object} nav navigation context ({nodes, index})
     * @returns {?Object}
     */
    keyTarget(key, item, nav) {
        const n = item.node;
        if (key === 'ArrowUp') {
            return item.parent ? item.parent.node : null;
        }
        if (key === 'ArrowDown') {
            return n.children.length ? n.children[0] : null;
        }
        if (key === 'ArrowLeft') {
            return nav.index > 0 ? nav.nodes[nav.index - 1].node : null;
        }
        if (key === 'ArrowRight') {
            return nav.index + 1 < nav.nodes.length ? nav.nodes[nav.index + 1].node : null;
        }
        if (key === 'Home') {
            return nav.nodes.length ? nav.nodes[0].node : null;
        }
        if (key === 'End') {
            return nav.nodes.length ? nav.nodes[nav.nodes.length - 1].node : null;
        }
        return null;
    }

    /** Draw the tree as it is now (on a step and at the end of the run). */
    draw() {
        const m = this.model;
        if (!m.root) {
            this.root.replaceChildren(this.empty);
            return;
        }
        const longest = Math.max(4, ...this.labels(m.root));
        const slot = Math.ceil(longest * CHAR_W + GAP * 2);
        const {nodes, width, height} = layoutTree(m.root, slot);
        let text = t('calltreesummary', {calls: m.count, repeated: m.repeated, depth: m.deepest}, this.lang);
        this.skips = this.memo ? memoSkips(m.root) : null;
        if (this.skips) {
            text = `${text} · ${t('calltreememosaved', {saved: this.skips.saved.size}, this.lang)}`;
        }
        this.summary.textContent = m.hidden ? `${text} · ${t('calltreemore', {count: m.hidden}, this.lang)}` : text;
        const onPath = new Set(m.path.filter(Boolean));
        const current = m.current;
        const pic = svg('svg', {width, height, viewBox: `0 0 ${width} ${height}`, role: 'group',
            'aria-label': this.summary.textContent, 'class': 'tiny_algorithm-calltree-svg'});
        let currentItem = null;
        nodes.forEach((item) => {
            if (item.parent) {
                pic.append(svg('line', {x1: item.parent.x, y1: item.parent.y + NODE_H / 2, x2: item.x, y2: item.y - NODE_H / 2,
                    'class': 'tiny_algorithm-calltree-edge'}));
            }
        });
        const byNode = new Map();
        nodes.forEach((item, index) => {
            if (item.node === current) {
                currentItem = item;
            }
            const g = this.nodeElement(item, onPath, current, {nodes, index, byNode});
            byNode.set(item.node, g);
            pic.append(g);
        });
        this.scroller.replaceChildren(pic);
        this.drawInspector();
        this.root.replaceChildren(this.memoBox, this.summary, this.scroller, this.inspector);
        // Keep the running call in sight.
        if (currentItem && !this.selected && this.scroller.clientWidth) {
            const left = currentItem.x - this.scroller.clientWidth / 2;
            this.scroller.scrollLeft = Math.max(0, left);
        }
    }

    /**
     * Lengths of the labels and values of a tree.
     *
     * @param {Object} node
     * @returns {number[]}
     */
    labels(node) {
        const out = [node.label.length, node.value === null ? 0 : String(node.value).length + 2];
        node.children.forEach((c) => out.push(...this.labels(c)));
        return out;
    }
}
