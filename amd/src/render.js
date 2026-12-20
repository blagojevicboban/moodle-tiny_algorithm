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
 * SVG renderer for layout primitives.
 *
 * @module tiny_algorithm/render
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {t as tr} from './strings';
import {layoutFunction} from './layout-lazy';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const COLORS = {
    stroke: '#1f2937',
    fill: {
        rect: '#dbeafe', para: '#dcfce7', diamond: '#fef3c7', hexagon: '#fae8ff', oval: '#e5e7eb', note: '#fff7ed',
        turtle: '#ecfccb', file: '#e0f2fe',
    },
};

/**
 * The mark of a block with a comment: a small speech bubble in its top right corner.
 *
 * @param {Object} it shape
 * @returns {string}
 */
const noteIcon = (it) => {
    const x = it.x + it.w - 8;
    const y = it.y - 6;
    return `<g class="tiny_algorithm-noteicon"><rect x="${x}" y="${y}" width="16" height="12" rx="3" fill="#fef9c3" ` +
        `stroke="#a16207"/><path d="M${x + 4},${y + 12} l2,4 l3,-4" fill="#fef9c3" stroke="#a16207"/>` +
        `<text x="${x + 8}" y="${y + 9}" text-anchor="middle" font-size="9" fill="#a16207">…</text></g>`;
};

/**
 * The mark of a locked block: a small padlock in its top left corner.
 *
 * @param {Object} it shape
 * @returns {string}
 */
const lockIcon = (it) => {
    const x = it.x - 6;
    const y = it.y - 6;
    return `<g class="tiny_algorithm-lockicon"><rect x="${x}" y="${y + 6}" width="12" height="9" rx="2" fill="#e5e7eb" ` +
        `stroke="#4b5563"/><path d="M${x + 3},${y + 6} v-2 a3,3 0 0 1 6,0 v2" fill="none" stroke="#4b5563" ` +
        `stroke-width="1.5"/></g>`;
};

/**
 * Class names and corner marks of a block: unreachable, gap, locked, comment.
 *
 * @param {Object} it shape
 * @returns {{cls: string, marks: string}}
 */
const decorations = (it) => ({
    cls: [it.faded ? 'tiny_algorithm-node tiny_algorithm-unreachable' : 'tiny_algorithm-node',
        it.gap ? 'tiny_algorithm-gap' : '', it.locked ? 'tiny_algorithm-locked' : ''].filter(Boolean).join(' '),
    marks: (it.note ? noteIcon(it) : '') + (it.locked ? lockIcon(it) : ''),
});

const shapeSvg = (it, editable = false) => {
    const {x, y, w, h} = it;
    const fill = COLORS.fill[it.shape] || '#fff';
    const attrs = `fill="${fill}" stroke="${COLORS.stroke}" stroke-width="1.5"`;
    let body;
    switch (it.shape) {
        case 'oval':
            body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" ${attrs}/>`;
            break;
        case 'para':
            body = `<polygon points="${x + 14},${y} ${x + w},${y} ${x + w - 14},${y + h} ${x},${y + h}" ${attrs}/>`;
            break;
        case 'diamond':
            body = `<polygon points="${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}" ${attrs}/>`;
            break;
        case 'hexagon':
            body = `<polygon points="${x + 16},${y} ${x + w - 16},${y} ${x + w},${y + h / 2} ${x + w - 16},${y + h} ` +
                `${x + 16},${y + h} ${x},${y + h / 2}" ${attrs}/>`;
            break;
        case 'note':
            body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs} stroke-dasharray="5 3"/>`;
            break;
        case 'turtle':
        case 'file':
            body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" ${attrs}/>`;
            break;
        default:
            body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;
    }
    const lines = it.lines && it.lines.length > 1 ? it.lines : null;
    const attrsText = 'text-anchor="middle" dominant-baseline="central" font-family="Segoe UI, Arial, sans-serif" ' +
        'font-size="13" fill="#111827"';
    const text = lines
        ? `<text x="${x + w / 2}" ${attrsText}>` + lines.map((ln, i) =>
            `<tspan x="${x + w / 2}" y="${y + h / 2 + (i - (lines.length - 1) / 2) * 16}">${esc(ln)}</tspan>`).join(' ') + '</text>'
        : `<text x="${x + w / 2}" y="${y + h / 2}" ${attrsText}>${esc(it.text)}</text>`;
    const nameLabel = `${tr(`b.${it.type}`)}: ${it.text}${it.locked ? ` (${tr('lockedlabel')})` : ''}`;
    const focus = editable && !['start', 'end'].includes(it.type) ?
        ` tabindex="-1" role="button" aria-label="${esc(nameLabel)}"` : '';
    const {cls, marks} = decorations(it);
    // The comment: a tooltip in the editor and the viewer; a title in a saved picture.
    const note = it.note ? ` data-note="${esc(it.note)}"` : '';
    const title = it.note && !editable ? `<title>${esc(it.note)}</title>` : '';
    return `<g class="${cls}" data-id="${esc(it.id)}"${focus}${note}>${title}${body}${text}${marks}</g>`;
};

const ARROW_L = 7; // Arrowhead length.
const ARROW_W = 3.5; // Half of its width.

const lineSvg = (it) => {
    const d = it.pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
    // A jump (Break, Continue, an early Return) is dashed, so it is not taken for the normal way.
    let s = `<path d="${d}" fill="none" stroke="${COLORS.stroke}" stroke-width="1.5"${it.jump ? ' stroke-dasharray="6 3"' : ''}/>`;
    const [[x1, y1], [x2, y2]] = it.pts.slice(-2);
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (it.arrow && len) {
        // Arrowhead with its tip on the end point, pointing along the last segment.
        const ux = (x2 - x1) / len;
        const uy = (y2 - y1) / len;
        const bx = x2 - ux * ARROW_L;
        const by = y2 - uy * ARROW_L;
        const pt = (x, y) => `${+x.toFixed(1)},${+y.toFixed(1)}`;
        s += `<path class="tiny_algorithm-arrow" d="M${pt(x2, y2)} L${pt(bx - uy * ARROW_W, by + ux * ARROW_W)} ` +
            `L${pt(bx + uy * ARROW_W, by - ux * ARROW_W)} Z" fill="${COLORS.stroke}"/>`;
    }
    if (it.label) {
        s += `<text x="${it.label.x}" y="${it.label.y}" text-anchor="middle" font-size="11" ` +
            `font-family="Segoe UI, Arial, sans-serif" fill="#374151">${esc(it.label.text)}</text>`;
    }
    if (it.branch) {
        s = `<g class="tiny_algorithm-edge" data-branch="${esc(it.branch)}">${s}</g>`;
    }
    return s;
};

/**
 * Mark the branch a decision has just taken (event 'branch' of the interpreter); null clears the mark.
 *
 * @param {Element} root element that holds the rendered SVG
 * @param {?{id: string, taken: boolean}} ev branch event
 */
export const showBranch = (root, ev) => {
    root.querySelectorAll('.tiny_algorithm-taken').forEach((n) => n.classList.remove('tiny_algorithm-taken'));
    if (ev) {
        const key = ev.branch !== undefined ? `${ev.id}:${ev.branch}` : `${ev.id}:${ev.taken ? 'T' : 'F'}`;
        root.querySelectorAll('.tiny_algorithm-edge').forEach((n) => {
            if (n.dataset.branch === key) {
                n.classList.add('tiny_algorithm-taken');
            }
        });
    }
};

/**
 * Render a function to SVG markup.
 *
 * @param {object} fn function to draw
 * @param {object} [opts]
 * @param {boolean} [opts.editable] include insertion slots ("+" handles)
 * @returns {{svg: string, slots: Array, width: number, height: number}}
 */
export const renderFunction = (fn, {editable = false} = {}) => {
    const {items, width, height} = layoutFunction(fn);
    const slots = [];
    let body = '';
    for (const it of items) {
        if (it.t === 'line') {
            body += lineSvg(it);
        }
    }
    for (const it of items) {
        if (it.t === 'shape') {
            body += shapeSvg(it, editable);
        } else if (it.t === 'slot' && editable) {
            slots.push(it);
            body += `<g class="tiny_algorithm-slot" data-slot="${slots.length - 1}" tabindex="-1" role="button" ` +
                `aria-label="${esc(tr('insertblock'))}">` +
                `<circle class="tiny_algorithm-slot-hit" cx="${it.x}" cy="${it.y}" r="18" fill="transparent"/>` +
                `<circle cx="${it.x}" cy="${it.y}" r="8" fill="#fff" stroke="#6b7280" stroke-width="1"/>` +
                `<path d="M${it.x - 4},${it.y} h8 M${it.x},${it.y - 4} v8" stroke="#6b7280" stroke-width="1.5"/></g>`;
        }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" ` +
        `viewBox="0 0 ${width} ${height}">${body}</svg>`;
    return {svg, slots, width, height};
};

const toBase64 = (text) => {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    bytes.forEach((b) => {
        bin += String.fromCharCode(b);
    });
    return btoa(bin);
};

/**
 * Render every function of the program stacked vertically into one static SVG.
 * The serialized model is embedded in <metadata> so the image alone can be re-opened for editing.
 *
 * @param {object} program
 * @returns {string} SVG markup
 */
export const renderProgram = (program) => {
    let y = 0;
    let width = 0;
    let body = '';
    for (const fn of program.functions) {
        const r = renderFunction(fn);
        body += `<g transform="translate(0,${y})">${r.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`;
        y += r.height;
        width = Math.max(width, r.width);
    }
    const meta = toBase64(JSON.stringify(program));
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${y}" viewBox="0 0 ${width} ${y}">` +
        `<metadata id="algorithm-model">${meta}</metadata><rect width="${width}" height="${y}" fill="#ffffff"/>${body}</svg>`;
};

/**
 * Extract the model embedded by renderProgram from SVG text (or null).
 *
 * @param {string} svgText
 * @returns {object|null}
 */
export const extractModel = (svgText) => {
    const m = /<metadata id="algorithm-model">([A-Za-z0-9+/=]+)<\/metadata>/.exec(svgText);
    if (!m) {
        return null;
    }
    const bin = atob(m[1]);
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
};
