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
 * draw.io (diagrams.net) flowchart to algorithm. The flowchart of a .drawio file (also an uncompressed .xml or a
 * compressed diagram) is rewritten as pseudocode: a rhombus is a decision, a parallelogram is a read or a print, any
 * other box is a statement written in it. The loops and the branches are found in the graph (a while loop, a repeat
 * loop and an if with or without else) and the pseudocode becomes blocks with tiny_algorithm/codeimport_pseudo.
 *
 * @module tiny_algorithm/drawioimport-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {parseXml} from './flowgorithm-lazy';
import {importPseudocode} from './codeimport_pseudo-lazy';
import {t} from './strings';

/** The most steps the walk over the graph takes (a graph with a loop that is never left stops here). */
const MAX_STEPS = 5000;

const YES = /^(yes|da|true|t|y|d|\+|ok)$/i;
const NO = /^(no|ne|false|f|n|-)$/i;
const START = /^(start|begin|pocetak|početak|pocni|počni)\b/i;
const END = /^(end|stop|kraj|finish|exit)\b/i;
const READ = /^(input|read|scan|get|ucitaj|učitaj|unesi|citaj|čitaj)\b/i;
const WRITE = /^(print|println|output|write|writeln|display|show|ispisi|ispiši|prikazi|prikaži|pisi|piši|ispis)\b/i;

/**
 * The text of a cell: the HTML of a label turned into lines, the entities decoded.
 *
 * @param {string} value value attribute
 * @returns {string[]} non-empty lines
 */
export const cellText = (value) => {
    let text = String(value || '');
    if (/<\/?(br|div|p|span|b|i|u|font|strong|em|li|ul)\b/i.test(text)) {
        text = text.replace(/<\s*br\s*\/?>|<\/(div|p|li)>/gi, '\n').replace(/<[^>]*>/g, '');
    }
    text = text.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&');
    return text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l !== '');
};

/**
 * Inflate a draw.io compressed diagram (base64, raw deflate, URL encoded) to the XML of the graph.
 *
 * @param {string} data content of a diagram element
 * @returns {Promise<string>}
 */
const inflate = async(data) => {
    const bin = atob(data.trim());
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const out = await new Response(stream).arrayBuffer();
    return decodeURIComponent(new TextDecoder().decode(out));
};

/**
 * The XML of the first diagram of a file.
 *
 * @param {string} text file
 * @returns {Promise<string>} the mxGraphModel element
 */
export const graphXml = async(text) => {
    const model = /<mxGraphModel[\s\S]*<\/mxGraphModel>/.exec(text);
    if (model) {
        return model[0];
    }
    const m = /<diagram\b[^>]*>([\s\S]*?)<\/diagram>/.exec(text);
    if (!m || !m[1].trim()) {
        throw new Error(t('importnoflow'));
    }
    return inflate(m[1]);
};

/**
 * The cells of the graph: vertices and edges with their text.
 *
 * @param {string} xml mxGraphModel
 * @returns {{nodes: Map, edges: Array}}
 */
const readCells = (xml) => {
    const root = parseXml(xml);
    const cells = [];
    const visit = (el, wrapper) => {
        if (el.name === 'mxCell') {
            const a = el.attrs;
            cells.push({id: (wrapper && wrapper.attrs.id) || a.id, value: (wrapper && wrapper.attrs.label) || a.value || '',
                style: a.style || '', vertex: a.vertex === '1', edge: a.edge === '1', source: a.source, target: a.target,
                parent: a.parent});
            return;
        }
        el.children.forEach((c) => visit(c, el.name === 'object' || el.name === 'UserObject' ? el : null));
    };
    visit(root, null);
    const edges = cells.filter((c) => c.edge && c.source && c.target);
    const byId = new Map(edges.map((e) => [e.id, e]));
    // A label that is a cell of its own, placed on an edge.
    cells.filter((c) => c.vertex && /edgeLabel/.test(c.style) && byId.has(c.parent)).forEach((c) => {
        byId.get(c.parent).value = byId.get(c.parent).value || c.value;
    });
    const nodes = new Map(cells.filter((c) => c.vertex && !/edgeLabel/.test(c.style)).map((c) => [c.id, c]));
    return {nodes, edges};
};

/**
 * What a box is: start, end, decision, io or process.
 *
 * @param {Object} cell cell
 * @param {string[]} lines its text
 * @returns {string}
 */
const kindOf = (cell, lines) => {
    const style = cell.style;
    const first = lines[0] || '';
    if (/rhombus|flowchart\.decision/.test(style)) {
        return 'decision';
    }
    if (/ellipse|flowchart\.terminator|flowchart\.start/.test(style) && lines.length === 1) {
        if (START.test(first)) {
            return 'start';
        }
        if (END.test(first)) {
            return 'end';
        }
    }
    if (lines.length === 1 && /^(start|begin|end|stop|kraj|početak|pocetak)$/i.test(first)) {
        return START.test(first) ? 'start' : 'end';
    }
    if (/parallelogram|flowchart\.(data|display|document|manual_input|stored_data)/.test(style)) {
        return 'io';
    }
    return 'process';
};

/**
 * The pseudocode line of a parallelogram: read a, b or print x.
 *
 * @param {string} line text of the box
 * @param {boolean} manual the shape of a manual input
 * @param {Set<string>} defined the variables that already have a value
 * @returns {string}
 */
const ioLine = (line, manual, defined) => {
    const prefixed = /^(input|output|ulaz|izlaz)\s*:\s*(.*)$/i.exec(line);
    if (prefixed) {
        return `${/^(input|ulaz)$/i.test(prefixed[1]) ? 'read' : 'print'} ${prefixed[2]}`;
    }
    if (READ.test(line) || WRITE.test(line)) {
        return line;
    }
    // A name that has no value yet is read, one that has a value is printed.
    const names = /^[A-Za-z_]\w*(\s*,\s*[A-Za-z_]\w*)*$/.test(line) ? line.split(/\s*,\s*/) : null;
    return manual || (names && names.some((n) => !defined.has(n))) ? `read ${line}` : `print ${line}`;
};

/**
 * Flowchart graph to pseudocode.
 *
 * @param {string} xml mxGraphModel
 * @returns {{code: string, warnings: string[]}}
 */
export const drawioToPseudo = (xml) => {
    const {nodes, edges} = readCells(xml);
    const warnings = [];
    const info = new Map();
    nodes.forEach((cell, id) => {
        const lines = cellText(cell.value);
        info.set(id, {cell, lines, kind: kindOf(cell, lines)});
    });
    const out = new Map();
    const into = new Map();
    edges.filter((e) => info.has(e.source) && info.has(e.target)).forEach((e) => {
        out.set(e.source, [...(out.get(e.source) || []), {to: e.target, label: cellText(e.value).join(' ')}]);
        into.set(e.target, [...(into.get(e.target) || []), e.source]);
    });
    const reachMemo = new Map();
    const reach = (a, b) => {
        const key = `${a}>${b}`;
        if (!reachMemo.has(key)) {
            const seen = new Set();
            const stack = [a];
            let found = false;
            while (stack.length && !found) {
                const n = stack.pop();
                for (const e of out.get(n) || []) {
                    if (e.to === b) {
                        found = true;
                        break;
                    }
                    if (!seen.has(e.to)) {
                        seen.add(e.to);
                        stack.push(e.to);
                    }
                }
            }
            reachMemo.set(key, found);
        }
        return reachMemo.get(key);
    };
    // The nodes met from a node, in the order of a walk that takes the first edge first.
    const order = (from) => {
        const seen = [];
        const stack = [from];
        while (stack.length) {
            const n = stack.pop();
            if (!seen.includes(n)) {
                seen.push(n);
                [...(out.get(n) || [])].reverse().forEach((e) => stack.push(e.to));
            }
        }
        return seen;
    };
    // The branches of a decision as {yes, no} (the targets), by the labels of the edges, else by their order.
    const branches = (id) => {
        const list = out.get(id) || [];
        let yes = list.find((e) => YES.test(e.label));
        let no = list.find((e) => NO.test(e.label));
        if (!yes && !no && list.length > 1) {
            warnings.push(t('importdrawionolabel', {text: info.get(id).lines.join(' ')}));
        }
        yes = yes || list.find((e) => e !== no);
        no = no || list.find((e) => e !== yes);
        return {yes: yes ? yes.to : null, no: no ? no.to : null};
    };
    const condition = (id) => info.get(id).lines.join(' ').replace(/\s*\?\s*$/, '');
    const negate = (c) => `not (${c})`;
    const lines = [];
    // The variables that have a value in what has been written so far.
    const defined = () => new Set(lines.flatMap((l) => {
        const m = /^(?:(?:read|input)\s+(.+)|(\w+)\s*(?:<-|:=|=(?!=)))/i.exec(l);
        if (!m) {
            return [];
        }
        return m[1] ? m[1].split(/\s*,\s*/) : [m[2]];
    }));
    let steps = 0;
    const doing = new Set();

    // A decision at the bottom of a loop that goes back to the node: the node starts a repeat loop.
    const tailOf = (n, stop) => {
        if (doing.has(n)) {
            return null;
        }
        const outside = (into.get(n) || []).some((p) => p !== n && !reach(n, p));
        if (!outside) {
            return null;
        }
        return [...info.keys()].find((d) => info.get(d).kind === 'decision' && d !== n && !stop.has(d) &&
            (out.get(d) || []).some((e) => e.to === n) && reach(n, d)) || null;
    };

    const build = (start, stop) => {
        let cur = start;
        while (cur && !stop.has(cur)) {
            if (++steps > MAX_STEPS) {
                warnings.push(t('importdrawiotoobig'));
                return;
            }
            const node = info.get(cur);
            const tail = tailOf(cur, stop);
            if (tail) {
                lines.push('repeat');
                doing.add(cur);
                build(cur, new Set([...stop, tail]));
                doing.delete(cur);
                const b = branches(tail);
                const back = b.yes === cur || (b.no !== cur && b.yes && reach(b.yes, cur)) ? 'yes' : 'no';
                lines.push(`until ${back === 'yes' ? negate(condition(tail)) : condition(tail)}`);
                cur = back === 'yes' ? b.no : b.yes;
                continue;
            }
            const next = (out.get(cur) || [])[0];
            if (node.kind === 'end') {
                return;
            }
            if (node.kind === 'decision') {
                cur = decide(cur, stop);
                continue;
            }
            if (node.kind === 'io') {
                node.lines.forEach((l) => lines.push(ioLine(l, /manual_input/.test(node.cell.style), defined())));
            } else if (node.kind === 'process') {
                node.lines.forEach((l) => lines.push(l));
            }
            if ((out.get(cur) || []).length > 1 && node.kind !== 'start') {
                warnings.push(t('importdrawiomanyedges', {text: node.lines.join(' ')}));
            }
            cur = next ? next.to : null;
        }
    };

    // A decision: a while loop when a branch comes back to it, else an if. Returns the node that goes on.
    const decide = (id, stop) => {
        const {yes, no} = branches(id);
        const comes = (to) => to && (to === id || reach(to, id));
        if (comes(yes) || comes(no)) {
            const loopYes = comes(yes);
            lines.push(`while ${loopYes ? condition(id) : negate(condition(id))} do`);
            build(loopYes ? yes : no, new Set([...stop, id]));
            lines.push('end while');
            return loopYes ? no : yes;
        }
        const seenFromNo = new Set(no ? order(no) : []);
        const join = (yes ? order(yes) : []).find((n) => seenFromNo.has(n)) || null;
        const stops = new Set([...stop, ...(join ? [join] : [])]);
        if (yes && yes !== join) {
            lines.push(`if ${condition(id)} then`);
            build(yes, stops);
            if (no && no !== join) {
                lines.push('else');
                build(no, stops);
            }
        } else if (no && no !== join) {
            lines.push(`if ${negate(condition(id))} then`);
            build(no, stops);
        } else {
            return join;
        }
        lines.push('end if');
        return join;
    };

    const starts = [...info.keys()].filter((id) => info.get(id).kind === 'start');
    const first = starts.length ? starts[0] : [...info.keys()].find((id) => !(into.get(id) || []).length && out.has(id));
    if (!first) {
        throw new Error(t('importnoflow'));
    }
    build(first, new Set());
    return {code: lines.join('\n'), warnings};
};

/**
 * A draw.io file as an algorithm.
 *
 * @param {string} text the file (a .drawio or an .xml)
 * @param {{name: string}} [opts]
 * @returns {Promise<{program: Object, blocks: number, warnings: string[]}>}
 */
export const importDrawio = async(text, opts = {}) => {
    const {code, warnings} = drawioToPseudo(await graphXml(text));
    const result = importPseudocode(code, opts);
    if (!result.blocks) {
        throw new Error(t('importnoflow'));
    }
    return {program: result.program, blocks: result.blocks, warnings: [...warnings, ...result.warnings.map((w) => w.text)]};
};
