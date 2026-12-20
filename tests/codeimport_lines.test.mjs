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
 * Tests of the option "lines" of the code import: every block keeps the line of the code (or the pseudocode) it was made
 * from, so an editor can jump from a block to its line. Without the option the blocks are unchanged.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {importPython} from '../amd/src/codeimport.js';
import {importCFamily} from '../amd/src/codeimport_c-lazy.js';
import {importPseudocode} from '../amd/src/codeimport_pseudo-lazy.js';
import {walk} from '../amd/src/model.js';
import {runSync} from '../amd/src/interpreter.js';

const blocks = (program) => {
    const found = [];
    program.functions.forEach((f) => walk(f.body, (b) => found.push(b)));
    return found;
};
const linesOf = (program, type) => blocks(program).filter((b) => b.type === type).map((b) => b.line);

const PY = 'n = 3\ns = 0\nfor i in range(1, n + 1):\n    if i % 2 == 0:\n        s = s + i\n    else:\n        s = s - 1\nprint(s)\n';

test('python: every block has the line of its statement, nested blocks too', () => {
    const {program} = importPython(PY, {lines: true});
    assert.deepEqual(linesOf(program, 'for'), [3]);
    assert.deepEqual(linesOf(program, 'if'), [4]);
    assert.deepEqual(linesOf(program, 'output'), [8]);
    assert.deepEqual(linesOf(program, 'assign').sort(), [1, 2, 5, 7]);
    // The declarations the import adds for the variables belong to no line.
    assert.ok(blocks(program).filter((b) => b.type !== 'declare').every((b) => Number.isInteger(b.line)), 'no statement without a line');
});

test('python: functions keep their lines', () => {
    const {program} = importPython('def f(x):\n    return x + 1\n\nprint(f(1))\n', {lines: true});
    assert.deepEqual(linesOf(program, 'return'), [2]);
    assert.deepEqual(linesOf(program, 'output'), [4]);
});

test('without the option no block gets a line, and the algorithm is the same', () => {
    const plain = importPython(PY).program;
    assert.ok(blocks(plain).every((b) => b.line === undefined));
    const marked = importPython(PY, {lines: true}).program;
    assert.equal(runSync(marked, []), runSync(plain, []));
    // The option of one import does not stay on for the next.
    importPython(PY, {lines: true});
    assert.ok(blocks(importPython(PY).program).every((b) => b.line === undefined));
});

const C = '#include <stdio.h>\nint main() {\n  int n = 3;\n  int s = 0;\n  for (int i = 1; i <= n; i++) {\n' +
    '    if (i % 2 == 0) {\n      s += i;\n    } else {\n      s -= 1;\n    }\n  }\n  printf("%d\\n", s);\n  return 0;\n}\n';

test('c: blocks have the line where their statement starts', () => {
    const {program} = importCFamily(C, {lines: true});
    assert.deepEqual(linesOf(program, 'if'), [6]);
    assert.deepEqual(linesOf(program, 'output'), [12]);
    assert.ok(linesOf(program, 'assign').includes(7) && linesOf(program, 'assign').includes(9));
    assert.ok(blocks(program).every((b) => Number.isInteger(b.line)), 'no block without a line');
});

test('c: no line without the option', () => {
    assert.ok(blocks(importCFamily(C).program).every((b) => b.line === undefined));
});

const PSEUDO = '// sum\nn <- 3\n\ns <- 0\nwhile n > 0 do\n  s <- s + n\n  n <- n - 1\nend while\n\nprint s\n';

test('pseudocode: lines are the lines of the pseudocode, not of the Python made from it', () => {
    const {program} = importPseudocode(PSEUDO, {lines: true});
    assert.deepEqual(linesOf(program, 'while'), [5]);
    assert.deepEqual(linesOf(program, 'output'), [10]);
    assert.deepEqual(linesOf(program, 'assign').sort((a, b) => a - b), [2, 4, 6, 7]);
    assert.equal(runSync(program, []), '6\n');
});

test('pseudocode: a warning names the pseudocode line', () => {
    const r = importPseudocode('x <- 1\n\n\nfoo bar baz qux\nprint x\n');
    assert.ok(r.warnings.length > 0);
    assert.equal(r.warnings[0].line, 4);
});
