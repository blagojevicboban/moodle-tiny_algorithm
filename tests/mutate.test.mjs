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
 * Tests of the mutations of find-the-bug questions.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgram, createBlock as B} from '../amd/src/model.js';
import {detectedMutations, fixPasses, mutateExpression, mutationReport, mutations, withFields} from '../amd/src/mutate.js';
import {computeExpected} from '../amd/src/tests.js';

const texts = (src, field) => mutateExpression(src, field).map((m) => m.text);

test('operators are replaced, texts in quotes are left alone', () => {
    assert.deepEqual(texts('i < n'), ['i <= n', 'i > n']);
    assert.deepEqual(texts('a = b'), ['a <> b']);
    assert.deepEqual(texts('"a < b" & x'), []);
    assert.deepEqual(texts('x > 0 AND y > 0'), ['x >= 0 AND y > 0', 'x < 0 AND y > 0', 'x > 1 AND y > 0',
        'x > 0 OR y > 0', 'x > 0 AND y >= 0', 'x > 0 AND y < 0', 'x > 0 AND y > 1']);
});

test('a minus sign in front of a number is not an operator', () => {
    assert.deepEqual(texts('-1'), ['-2', '-0']);
    assert.deepEqual(texts('s - 1'), ['s + 1', 's - 2', 's - 0']);
});

test('the end of a For loop also gets one more and one less', () => {
    assert.deepEqual(texts('n', 'end'), ['n - 1', 'n + 1']);
    assert.deepEqual(texts('10', 'end'), ['11', '9']);
});

const program = () => {
    const p = createProgram();
    p.functions[0].body = [B('declare', {name: 's, i, n', vartype: 'Integer'}), B('input', {target: 'n'}),
        B('assign', {target: 's', expr: '0'}),
        B('for', {variable: 'i', start: '1', end: 'n', step: '1', body: [B('assign', {target: 's', expr: 's + i'})]}),
        B('output', {expr: 's', newline: true})];
    return p;
};

test('mutations list the block, the field and both texts', () => {
    const p = program();
    const list = mutations(p);
    const loop = p.functions[0].body[3];
    assert.ok(list.some((m) => m.block === loop.id && m.field === 'end' && m.after === 'n - 1'));
    assert.ok(list.every((m) => m.before !== m.after));
});

test('only the mutations the tests notice are kept, and the fix is checked by the tests', () => {
    const p = program();
    const {tests} = computeExpected(p, [{inputs: '4'}, {inputs: '1'}]);
    const found = detectedMutations(p, tests);
    assert.ok(found.length > 3);
    const loop = p.functions[0].body[3];
    const bug = found.find((m) => m.block === loop.id && m.field === 'end' && m.after === 'n - 1');
    assert.ok(bug && bug.failed === 2);
    const buggy = withFields(p, bug.block, {[bug.field]: bug.after});
    assert.equal(fixPasses(buggy, loop.id, {start: '1', end: 'n', step: '1'}, tests), true);
    assert.equal(fixPasses(buggy, loop.id, {start: '1', end: 'n + 1', step: '1'}, tests), false);
    assert.equal(fixPasses(buggy, 'nothing', {end: 'n'}, tests), false);
});

test('a fix changes only the fields a mutation may change', () => {
    const p = program();
    const loop = p.functions[0].body[3];
    const changed = withFields(p, loop.id, {end: '5', variable: 'k'});
    assert.equal(changed.functions[0].body[3].end, '5');
    assert.equal(changed.functions[0].body[3].variable, 'i');
    assert.equal(p.functions[0].body[3].end, 'n');
});

test('mutationReport separates killed and survived mutations and computes score', () => {
    const p = program();
    const weak = computeExpected(p, [{inputs: '1'}]).tests;
    const strong = computeExpected(p, [{inputs: '1'}, {inputs: '4'}, {inputs: '0'}]).tests;
    const rWeak = mutationReport(p, weak);
    const rStrong = mutationReport(p, strong);
    assert.equal(rWeak.killed.length + rWeak.survived.length, rWeak.total);
    assert.ok(rStrong.killed.length >= rWeak.killed.length);
    assert.ok(rStrong.score >= rWeak.score);
});

test('structural mutations include swapping if/else branches and removing statements', () => {
    const p = createProgram();
    const cond = B('if', {
        cond: 'x > 0',
        then: [B('output', {expr: '"pos"', newline: true})],
        'else': [B('output', {expr: '"nonpos"', newline: true})],
    });
    p.functions[0].body = [B('declare', {name: 'x', vartype: 'Integer'}), B('input', {target: 'x'}), cond];
    const list = mutations(p);
    const swap = list.find((m) => m.block === cond.id && m.kind === 'branch');
    const rem = list.find((m) => m.kind === 'remove');
    assert.ok(swap, 'expected a branch-swap mutation');
    assert.ok(rem, 'expected a statement-removal mutation');
    const swapped = withFields(p, swap.block, {[swap.field]: swap.after});
    assert.equal(swapped.functions[0].body[2].then[0].expr, '"nonpos"');
    assert.equal(swapped.functions[0].body[2].else[0].expr, '"pos"');
    const removed = withFields(p, rem.block, {[rem.field]: rem.after});
    assert.ok(removed);
});
