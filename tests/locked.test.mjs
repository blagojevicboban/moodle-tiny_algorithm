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
 * Tests of locked blocks: the mark is found in nested blocks, drawn in the diagram, and not copied.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {copyBlock, createBlock as B, hasLocked} from '../amd/src/model.js';
import {renderFunction} from '../amd/src/render.js';

test('a block is protected when it or a block inside it is locked', () => {
    const inner = B('assign', {locked: true});
    const loop = B('while', {body: [B('output'), inner]});
    assert.equal(hasLocked(inner), true);
    assert.equal(hasLocked(loop), true);
    assert.equal(hasLocked(B('while', {body: [B('output')]})), false);
    const sw = B('switch');
    sw.cases[1].body.push(B('output', {locked: true}));
    assert.equal(hasLocked(sw), true);
});

test('a copy of a locked block is not locked', () => {
    const copy = copyBlock(B('assign', {locked: true}));
    assert.equal(copy.locked, undefined);
});

test('a locked block is drawn with a padlock', () => {
    const fn = {name: 'Main', params: [], returnType: null, body: [B('assign', {locked: true}), B('output')]};
    const {svg} = renderFunction(fn);
    assert.equal(svg.split('tiny_algorithm-lockicon').length - 1, 1);
    assert.equal(svg.split('tiny_algorithm-locked').length - 1, 1);
});
