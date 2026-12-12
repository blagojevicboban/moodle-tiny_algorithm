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
 * Tests of the prediction helpers: the list of blocks and the value before a block.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgram, createBlock as B} from '../amd/src/model.js';
import {listBlocks, valueBefore} from '../amd/src/predict.js';

const out = B('output', {expr: 's', newline: true});
const program = () => {
    const p = createProgram();
    p.functions[0].body = [B('declare', {name: 's'}), B('declare', {name: 'i'}), B('assign', {target: 's', expr: '0'}),
        B('for', {variable: 'i', start: '1', end: '4', step: '1', body: [B('assign', {target: 's', expr: 's + i'})]}), out];
    return p;
};

test('blocks are listed in reading order, nested ones deeper', () => {
    const list = listBlocks(program());
    assert.equal(list.length, 6);
    assert.equal(list[4].depth, 1);
    assert.equal(list[5].id, out.id);
});

test('the value before the output block is the sum', () => {
    assert.deepEqual(valueBefore(program(), '', out.id, 's'), {value: '10', error: null});
});

test('the n-th time a block in a loop runs, and the last time', () => {
    const p = program();
    const inner = p.functions[0].body[3].body[0].id;
    assert.equal(valueBefore(p, '', inner, 's', 3).value, '3');
    assert.equal(valueBefore(p, '', inner, 's', 0).value, '6');
    assert.equal(valueBefore(p, '', inner, 's', 9).value, null);
});

test('a missing variable gives no value', () => {
    assert.equal(valueBefore(program(), '', out.id, 'nothing').value, null);
});
