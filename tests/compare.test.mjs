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
 * Tests of compareRuns: the counts of two algorithms on the same input.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgram, createBlock as B} from '../amd/src/model.js';
import {compareRuns, frameAt, measureRun, outputAt} from '../amd/src/compare-lazy.js';

const prog = (...body) => {
    const p = createProgram();
    p.functions[0].body = body;
    return p;
};

// Sum of 1..4 by a loop, and by a formula.
const loop = () => prog(B('declare', {name: 's'}), B('declare', {name: 'i'}), B('assign', {target: 's', expr: '0'}),
    B('for', {variable: 'i', start: '1', end: '4', step: '1', body: [B('assign', {target: 's', expr: 's + i'})]}),
    B('output', {expr: 's', newline: true}));
const formula = () => prog(B('declare', {name: 's'}), B('assign', {target: 's', expr: '4 * 5 / 2'}),
    B('output', {expr: 's', newline: true}));

test('the same output with fewer steps is reported', () => {
    const r = compareRuns(loop(), formula(), '');
    assert.equal(r.same, true);
    assert.ok(r.a.steps > r.b.steps);
    assert.equal(r.b.steps, 3);
});

test('different outputs are different', () => {
    const wrong = prog(B('output', {expr: '7', newline: true}));
    assert.equal(compareRuns(loop(), wrong, '').same, false);
});

test('decisions and array writes are counted', () => {
    const p = prog(B('declare', {name: 'a', varType: 'Integer', size: '3'}), B('declare', {name: 'i'}),
        B('for', {variable: 'i', start: '0', end: '2', step: '1', body: [B('assign', {target: 'a[i]', expr: 'i'})]}),
        B('if', {cond: 'a[2] > 1', then: [B('output', {expr: '"big"', newline: true})], else: []}));
    const run = measureRun(p, '');
    assert.equal(run.writes, 3);
    assert.equal(run.decisions >= 1, true);
});

test('the output after some steps grows with the steps', () => {
    const run = measureRun(loop(), '');
    assert.equal(outputAt(run, 0), '');
    assert.equal(outputAt(run, run.steps), '10\n');
});

test('an error stops one run only', () => {
    const bad = prog(B('output', {expr: 'x + 1', newline: true}));
    const r = compareRuns(loop(), bad, '');
    assert.equal(r.same, false);
    assert.ok(r.b.error);
    assert.equal(r.a.error, null);
});

test('race frames capture per-step numeric arrays and changed indices', () => {
    const p = prog(
        B('declare', {name: 'a', varType: 'Integer', size: '3'}),
        B('assign', {target: 'a[0]', expr: '5'}),
        B('assign', {target: 'a[1]', expr: '2'}),
        B('assign', {target: 'a[2]', expr: '8'}),
    );
    const run = measureRun(p, '');
    assert.ok(run.frames.length >= 4);
    assert.equal(frameAt(run, 0).array, null);
    const last = frameAt(run, run.steps);
    assert.equal(last.array.name, 'a');
    assert.deepEqual(last.array.values, [5, 2, 8]);
    assert.ok(run.frames.some((f) => f.changed.includes(1)));
});
