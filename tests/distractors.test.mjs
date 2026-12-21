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
 * The wrong blocks of a Parsons exercise and the teacher's choices of an exercise.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {makeDistractors} from '../amd/src/distractors-lazy.js';
import {buildGaps, buildParsons, gapCandidates, parseChoices, stringifyChoices} from '../amd/src/exercise-lazy.js';
import {signature, checkOrder} from '../amd/src/order-lazy.js';

const program = () => ({name: 'sum', functions: [{name: 'main', params: [], body: [
    {id: 'b1', type: 'input', target: 'n'},
    {id: 'b2', type: 'assign', target: 'sum', expr: '0'},
    {id: 'b3', type: 'for', var: 'i', start: '1', end: 'n', step: '1', body: [
        {id: 'b4', type: 'assign', target: 'sum', expr: 'sum + i'},
    ]},
    {id: 'b5', type: 'output', expr: 'sum'},
]}]});

test('the same seed gives the same wrong blocks, none equal to a block of the solution', () => {
    const made = makeDistractors(program(), 5, 7);
    assert.equal(made.length, 5);
    assert.deepEqual(made, makeDistractors(program(), 5, 7));
    assert.notDeepEqual(made, makeDistractors(program(), 5, 8));
    const real = new Set();
    const walk = (list) => list.forEach((b) => {
        real.add(signature(b));
        walk(b.body || []);
    });
    walk(program().functions[0].body);
    made.forEach((d) => assert.ok(!real.has(signature(d.block)), JSON.stringify(d.block)));
    assert.equal(new Set(made.map((d) => d.block.id)).size, 5);
});

test('no more wrong blocks than asked for, and at most five', () => {
    assert.equal(makeDistractors(program(), 0, 1).length, 0);
    assert.equal(makeDistractors(program(), 2, 1).length, 2);
    assert.equal(makeDistractors(program(), 9, 1).length, 5);
    assert.equal(makeDistractors({name: 'x', functions: [{name: 'main', body: []}]}, 3, 1).length, 0);
});

test('wrong blocks are mixed into the Parsons blocks and count as not in place', () => {
    const extra = makeDistractors(program(), 2, 3);
    const built = buildParsons(program(), 11, extra);
    assert.equal(built.functions[0].body.length, 7);
    assert.equal(buildParsons(program(), 11).functions[0].body.length, 5);
    const answer = program();
    answer.functions[0].body.push(extra[0].block);
    assert.deepEqual(checkOrder(answer, program()).wrong, [extra[0].block.id]);
});

test('the fields the teacher chose are the gaps of every reader', () => {
    assert.deepEqual(gapCandidates(program()).map((c) => `${c.id}.${c.field}`),
        ['b2.expr', 'b3.start', 'b3.end', 'b4.expr', 'b5.expr']);
    [1, 2, 99].forEach((seed) => {
        const built = buildGaps(program(), 1, seed, [['b4', 'expr'], ['b3', 'end']]);
        assert.equal(built.functions[0].body[2].end, '');
        assert.equal(built.functions[0].body[2].body[0].expr, '');
        assert.equal(built.functions[0].body[1].expr, '0');
    });
    // Fields that are not there any more: gaps are chosen as without a choice.
    assert.deepEqual(buildGaps(program(), 2, 5, [['zz', 'expr']]), buildGaps(program(), 2, 5));
});

test('the choices survive the attribute; a broken one is no choice', () => {
    const choices = {distractors: makeDistractors(program(), 2, 3), fields: []};
    assert.deepEqual(parseChoices(stringifyChoices(choices)).distractors, choices.distractors);
    assert.equal(stringifyChoices({distractors: [], fields: []}), '');
    assert.deepEqual(parseChoices('{"distractors": 5, "fields": [1]}'), {distractors: [], fields: []});
    assert.deepEqual(parseChoices('nonsense'), {distractors: [], fields: []});
});
