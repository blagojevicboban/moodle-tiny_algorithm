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
 * Tests of explainFailure: the block and the state where a failed test first goes wrong.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgram, createBlock as B} from '../amd/src/model.js';
import {explainFailure} from '../amd/src/divergence-lazy.js';

const prog = (...body) => {
    const p = createProgram();
    p.functions[0].body = body;
    return p;
};

// Writes 1..n, each on its own line; "upto" is the loop condition.
const counting = (cond) => prog(
    B('declare', {name: 'n'}), B('declare', {name: 'i'}),
    B('input', {target: 'n'}), B('assign', {target: 'i', expr: '1'}),
    B('while', {cond, body: [B('output', {expr: 'i', newline: true}), B('assign', {target: 'i', expr: 'i + 1'})]}));

test('a right run has nothing to explain', () => {
    assert.equal(explainFailure(counting('i <= n'), {inputs: '3', expected: '1\n2\n3'}), null);
});

test('a wrong value is found at its block with the variables before it', () => {
    const p = prog(B('declare', {name: 'i'}), B('assign', {target: 'i', expr: '1'}),
        B('output', {expr: 'i', newline: true}), B('assign', {target: 'i', expr: 'i + 2'}),
        B('output', {expr: 'i', newline: true}));
    const r = explainFailure(p, {inputs: '', expected: '1\n2'});
    assert.equal(r.kind, 'wrong');
    assert.equal(r.line, 1);
    assert.equal(r.expected, '2');
    assert.equal(r.got, '3');
    assert.equal(r.id, p.functions[0].body[4].id);
    assert.equal(r.vars.find((v) => v.name === 'i').value, 3);
});

test('a loop that stops one too early is reported as missing', () => {
    const r = explainFailure(counting('i < n'), {inputs: '3', expected: '1\n2\n3'});
    assert.equal(r.kind, 'missing');
    assert.equal(r.line, 2);
    assert.equal(r.expected, '3');
});

test('a line nobody expected is extra', () => {
    const r = explainFailure(counting('i <= n + 1'), {inputs: '2', expected: '1\n2'});
    assert.equal(r.kind, 'extra');
    assert.equal(r.line, 2);
    assert.equal(r.got, '3');
});

test('comparison options are used', () => {
    const p = prog(B('output', {expr: '"HELLO"', newline: true}));
    assert.equal(explainFailure(p, {inputs: '', expected: 'hello'}, {ignorecase: true}), null);
    assert.equal(explainFailure(p, {inputs: '', expected: 'hello'}).kind, 'wrong');
});

test('call tests and runs that fail are not explained', () => {
    assert.equal(explainFailure(counting('i <= n'), {inputs: '', expected: '1', call: 'Sum(1, 2)'}), null);
    assert.equal(explainFailure(counting('i <= n'), {inputs: '', expected: '1'}), null);
});
