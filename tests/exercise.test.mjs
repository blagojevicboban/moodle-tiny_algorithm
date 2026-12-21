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
 * Tests of the Parsons and fill-the-gaps exercises of a page and of Check order.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildGaps, buildParsons, exerciseClasses, exerciseOf, seedFor} from '../amd/src/exercise-lazy.js';
import {checkOrder} from '../amd/src/order-lazy.js';
import {walk} from '../amd/src/model.js';
import {TEMPLATES} from '../amd/src/templates-lazy.js';

const solution = () => TEMPLATES.find((t) => t.id === 'bubble_sort').build();
const ids = (program) => {
    const list = [];
    program.functions.forEach((f) => walk(f.body, (b) => list.push(b.id)));
    return list.sort();
};

test('the classes of an image tell the exercise and survive a round trip', () => {
    for (const exercise of [{kind: 'parsons', gaps: 0, check: true}, {kind: 'parsons', gaps: 0, check: false},
        {kind: 'gaps', gaps: 3, check: false}]) {
        assert.deepEqual(exerciseOf(['img-fluid', ...exerciseClasses(exercise)]), exercise);
    }
    assert.equal(exerciseOf(['tiny_algorithm-image', 'algorithm-gaps-x']), null);
    assert.deepEqual(exerciseClasses(null), []);
    assert.deepEqual(exerciseClasses({kind: 'gaps', gaps: 99}), ['algorithm-gaps-10']);
});

test('a Parsons exercise keeps every block, out of its place, the same for the same seed', () => {
    const program = solution();
    const made = buildParsons(program, seedFor('5:x'));
    assert.deepEqual(ids(made), ids(program));
    made.functions.forEach((f) => f.body.forEach((b) => assert.equal((b.body || []).length + (b.then || []).length, 0)));
    assert.deepEqual(buildParsons(program, seedFor('5:x')), made);
    assert.notDeepEqual(buildParsons(program, seedFor('6:x')), made);
    const check = checkOrder(made, program);
    assert.ok(check.placed < check.total && check.wrong.length > 0);
    assert.deepEqual(checkOrder(program, program), {wrong: [], placed: check.total, total: check.total});
});

test('a fill-the-gaps exercise empties that many expressions and leaves the solution alone', () => {
    const program = solution();
    const before = JSON.stringify(program);
    const made = buildGaps(program, 3, 11);
    let empty = 0;
    made.functions.forEach((f) => walk(f.body, (b) => (b.gaps || []).forEach((field) => {
        assert.equal(b[field], '');
        empty++;
    })));
    assert.equal(empty, 3);
    assert.equal(JSON.stringify(program), before);
});
