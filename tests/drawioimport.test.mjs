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
 * Tests of the draw.io import.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import {importDrawio, cellText} from '../amd/src/drawioimport-lazy.js';
import {runSync} from '../amd/src/interpreter.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** A graph from [id, kind, text] boxes and [from, to, label] arrows. */
const graph = (boxes, arrows) => {
    const styles = {start: 'ellipse;whiteSpace=wrap;html=1;', decision: 'rhombus;whiteSpace=wrap;html=1;',
        io: 'shape=parallelogram;perimeter=parallelogramPerimeter;html=1;', box: 'rounded=0;whiteSpace=wrap;html=1;'};
    const cells = boxes.map(([id, kind, text]) => `<mxCell id="${id}" value="${esc(text)}" style="${styles[kind]}" vertex="1" parent="1"><mxGeometry as="geometry"/></mxCell>`);
    const edges = arrows.map(([a, b, label = ''], i) => `<mxCell id="e${i}" value="${label}" edge="1" parent="1" source="${a}" target="${b}"><mxGeometry relative="1" as="geometry"/></mxCell>`);
    return `<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells.join('')}${edges.join('')}</root></mxGraphModel>`;
};
const file = (xml) => `<mxfile><diagram name="Page-1">${xml}</diagram></mxfile>`;
const run = async(xml, inputs) => {
    const r = await importDrawio(file(xml));
    assert.deepEqual(r.warnings, []);
    return runSync(r.program, inputs, {seed: 1}).toString();
};

test('text of a cell: html, entities and lines', () => {
    assert.deepEqual(cellText('x &lt; 3<br>y = 1'), ['x < 3', 'y = 1']);
    assert.deepEqual(cellText('a < b'), ['a < b']);
    assert.deepEqual(cellText('<div>read n</div><div>s = 0</div>'), ['read n', 's = 0']);
});

test('a loop that sums 1..n (while from a decision)', async() => {
    const xml = graph([['s', 'start', 'Start'], ['r', 'io', 'n'], ['a', 'box', 's = 0'], ['b', 'box', 'i = 1'],
        ['d', 'decision', 'i <= n?'], ['c', 'box', 's = s + i'], ['e', 'box', 'i = i + 1'], ['p', 'io', 's'],
        ['z', 'start', 'End']],
    [['s', 'r'], ['r', 'a'], ['a', 'b'], ['b', 'd'], ['d', 'c', 'Yes'], ['c', 'e'], ['e', 'd'], ['d', 'p', 'No'],
        ['p', 'z']]);
    const out = await run(xml, ['4']);
    assert.equal(out.trim(), '10');
});

test('an if with else and a join, the arrows in any order', async() => {
    const xml = graph([['s', 'start', 'Start'], ['r', 'io', 'Input: x'], ['d', 'decision', 'x mod 2 = 0?'],
        ['y', 'io', 'Output: "even"'], ['n', 'io', 'Output: "odd"'], ['k', 'io', 'Output: "bye"'], ['z', 'start', 'End']],
    [['s', 'r'], ['r', 'd'], ['d', 'n', 'No'], ['d', 'y', 'Yes'], ['y', 'k'], ['n', 'k'], ['k', 'z']]);
    assert.equal((await run(xml, ['4'])).trim().replace(/\s+/g, ' '), 'even bye');
    assert.equal((await run(xml, ['3'])).trim().replace(/\s+/g, ' '), 'odd bye');
});

test('an if without else', async() => {
    const xml = graph([['s', 'start', 'Start'], ['r', 'io', 'x'], ['d', 'decision', 'x < 0'], ['a', 'box', 'x = 0 - x'],
        ['p', 'io', 'x'], ['z', 'start', 'End']],
    [['s', 'r'], ['r', 'd'], ['d', 'a', 'Da'], ['d', 'p', 'Ne'], ['a', 'p'], ['p', 'z']]);
    assert.equal((await run(xml, ['-5'])).trim(), '5');
    assert.equal((await run(xml, ['7'])).trim(), '7');
});

test('a loop with the test at the bottom becomes repeat until', async() => {
    const xml = graph([['s', 'start', 'Start'], ['a', 'box', 'n = 0'], ['b', 'box', 'n = n + 3'], ['p', 'io', 'n'],
        ['d', 'decision', 'n >= 10?'], ['z', 'start', 'End']],
    [['s', 'a'], ['a', 'b'], ['b', 'p'], ['p', 'd'], ['d', 'b', 'No'], ['d', 'z', 'Yes']]);
    assert.equal((await run(xml, [])).trim().replace(/\s+/g, ' '), '3 6 9 12');
});

test('a loop whose body is an if (both branches go back to the loop)', async() => {
    const xml = graph([['s', 'start', 'Start'], ['a', 'box', 'i = 1'], ['d', 'decision', 'i <= 5'],
        ['q', 'decision', 'i mod 2 = 1'], ['p', 'io', 'i'], ['e', 'box', 'i = i + 1'], ['z', 'start', 'End']],
    [['s', 'a'], ['a', 'd'], ['d', 'q', 'Yes'], ['d', 'z', 'No'], ['q', 'p', 'Yes'], ['q', 'e', 'No'], ['p', 'e'],
        ['e', 'd']]);
    assert.equal((await run(xml, [])).trim().replace(/\s+/g, ' '), '1 3 5');
});

test('a compressed diagram (base64, raw deflate, URL encoded)', async() => {
    const xml = graph([['s', 'start', 'Start'], ['a', 'io', '"hi"'], ['z', 'start', 'End']], [['s', 'a'], ['a', 'z']]);
    const packed = zlib.deflateRawSync(Buffer.from(encodeURIComponent(xml))).toString('base64');
    const r = await importDrawio(`<mxfile><diagram name="P">${packed}</diagram></mxfile>`);
    assert.equal(runSync(r.program, [], {seed: 1}).trim(), 'hi');
});

test('a file with no flowchart is refused', async() => {
    await assert.rejects(() => importDrawio('<mxfile><diagram></diagram></mxfile>'));
});
