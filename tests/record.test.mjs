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
 * Tests for WebM execution recording frame collector and SVG highlighter.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgram, createBlock as B} from '../amd/src/model.js';
import {collectFrames, highlightSvg} from '../amd/src/record-lazy.js';

test('collectFrames records steps, outputs and numeric arrays up to maxFrames', () => {
    const p = createProgram();
    p.functions[0].body = [
        B('declare', {name: 'a', varType: 'Integer', size: '2'}),
        B('assign', {target: 'a[0]', expr: '3'}),
        B('assign', {target: 'a[1]', expr: '7'}),
        B('output', {expr: 'a[0] + a[1]', newline: true}),
    ];
    const frames = collectFrames(p, '', 50);
    assert.ok(frames.length >= 4);
    assert.equal(frames[frames.length - 1].output.trim(), '10');
    assert.deepEqual(frames[frames.length - 1].array.values, [3, 7]);
});

test('highlightSvg injects inline highlight style for the active block', () => {
    const svg = '<svg viewBox="0 0 100 100"><g data-id="b1"><rect/></g></svg>';
    const out = highlightSvg(svg, 'b1');
    assert.match(out, /g\[data-id="b1"\]/);
    assert.equal(highlightSvg(svg, null), svg);
});
