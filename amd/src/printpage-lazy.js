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
 * Print page: the diagram and its code side by side on one page, for the browser's Print (also Save as PDF).
 * The page is made in a hidden frame and removed after printing.
 *
 * @module tiny_algorithm/printpage-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {renderProgram} from './render';
import {generate} from './codegen';

/** Style of the printed page. */
const STYLE = 'body{font-family:Segoe UI,Arial,sans-serif;margin:1.2cm;color:#111}' +
    'h1{font-size:18pt;margin:0 0 .4cm}.pair{display:flex;gap:.8cm;align-items:flex-start}' +
    '.pic{flex:0 0 auto;max-width:55%}.pic svg{max-width:100%;height:auto}' +
    'pre{flex:1 1 0;margin:0;font:10pt/1.35 Consolas,Menlo,monospace;white-space:pre-wrap;border-left:2px solid #94a3b8;' +
    'padding-left:.5cm}h2{font-size:11pt;margin:0 0 .2cm;color:#475569}' +
    '@media print{.pair{break-inside:auto}@page{margin:1cm}}';

/**
 * The document of the page.
 *
 * @param {Document} doc document of the frame
 * @param {Object} program algorithm
 * @param {string} lang language of the code
 * @param {{title: string, diagram: string, code: string}} labels texts of the page
 */
export const buildPage = (doc, program, lang, labels) => {
    const style = doc.createElement('style');
    style.textContent = STYLE;
    doc.head.append(style);
    doc.title = labels.title;
    const h1 = doc.createElement('h1');
    h1.textContent = labels.title;
    const pair = doc.createElement('div');
    pair.className = 'pair';
    const pic = doc.createElement('div');
    pic.className = 'pic';
    const picHead = doc.createElement('h2');
    picHead.textContent = labels.diagram;
    const holder = doc.createElement('div');
    // The picture is made by the plugin's own renderer from the algorithm.
    holder.innerHTML = renderProgram(program);
    pic.append(picHead, holder);
    const codeBox = doc.createElement('div');
    const codeHead = doc.createElement('h2');
    codeHead.textContent = labels.code;
    const pre = doc.createElement('pre');
    pre.textContent = generate(lang, program);
    codeBox.append(codeHead, pre);
    codeBox.style.flex = '1 1 0';
    pair.append(pic, codeBox);
    doc.body.append(h1, pair);
};

/**
 * Print the algorithm (a hidden frame, then the print dialog).
 *
 * @param {Object} program algorithm
 * @param {string} lang language of the code
 * @param {{title: string, diagram: string, code: string}} labels texts of the page
 */
export const printAlgorithm = (program, lang, labels) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.append(frame);
    const doc = frame.contentDocument;
    buildPage(doc, program, lang, labels);
    const done = () => setTimeout(() => frame.remove(), 500);
    frame.contentWindow.addEventListener('afterprint', done);
    frame.contentWindow.focus();
    frame.contentWindow.print();
};
