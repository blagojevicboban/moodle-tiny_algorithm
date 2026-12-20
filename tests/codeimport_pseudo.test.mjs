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
 * Tests of pseudocode to diagram: the pseudocode of a textbook becomes Python and then a flowchart that runs the same.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {expr, importPseudocode, looksLikePseudo, pseudoToPython} from '../amd/src/codeimport_pseudo-lazy.js';
import {runSync} from '../amd/src/interpreter.js';

const run = (code, inputs = []) => {
    const r = importPseudocode(code);
    assert.deepEqual(r.warnings, [], 'no line is lost');
    return runSync(r.program, inputs, {seed: 1});
};

test('expressions: <>, and, or, not, mod, div and = in a condition', () => {
    assert.equal(expr('a <> b AND NOT c', true), 'a != b and not c');
    assert.equal(expr('a mod 2 = 0', true), 'a % 2 == 0');
    assert.equal(expr('a div 2'), 'a // 2');
    assert.equal(expr('x <= 3 or y >= 4', true), 'x <= 3 or y >= 4');
    assert.equal(expr('s = "a = b"', true), 's == "a = b"');
});

test('a sum of the even numbers with if, else if, for and next', () => {
    const code = `algorithm Sum
integer n, s, i
read n
s <- 0
for i = 1 to n do
  if i mod 2 = 0 then
    s <- s + i
  else if i = 7 then
    s := s + 100
  else
    s = s + 1
  end if
next i
print "Sum: " & s
end`;
    assert.equal(run(code, ['8']).trim(), 'Sum: ' + (1 + 2 + 1 + 4 + 1 + 6 + 100 + 8 + 0));
});

test('while, repeat until, downto, step and a function with return', () => {
    assert.equal(run('n <- 5\nf <- 1\nwhile n > 1 do\n f <- f * n\n n <- n - 1\nend while\nprint f').trim(), '120');
    assert.equal(run('i <- 0\nrepeat\n  i <- i + 1\nuntil i >= 3\nprint i').trim(), '3');
    assert.equal(run('for i = 5 downto 3 do\n print i\nend for').trim().split('\n').join(','), '5,4,3');
    assert.equal(run('for i = 0 to 10 step 5 do\n print i\nend for').trim().split('\n').join(','), '0,5,10');
    const code = 'function Square(x)\n return x * x\nend function\nprint Square(7)';
    assert.equal(run(code).trim(), '49');
});

test('Serbian keywords: ucitaj, ispisi, ako onda inace, dok radi, za do', () => {
    const code = 'ucitaj n\ns <- 0\nza i = 1 do n\n  ako i mod 2 = 1 onda\n    s <- s + i\n  kraj ako\nkraj za\nispisi s';
    assert.equal(run(code, ['5']).trim(), '9');
});

test('arrays, a real number and a comment', () => {
    const code = 'integer a[3]\nreal x\n// fill\na[0] <- 4\na[1] <- 5\na[2] <- a[0] + a[1]\nx <- a[2] / 2\nprint a[2], x';
    assert.equal(run(code).trim(), '9 4.5');
});

test('a line that is not pseudocode is reported and kept as a comment', () => {
    const r = importPseudocode('print 1\nthis is not an instruction\nprint 2');
    assert.ok(r.warnings.length >= 1);
    assert.equal(runSync(r.program, [], {seed: 1}).trim().split('\n').join(','), '1,2');
});

test('pseudocode is told from Python', () => {
    assert.ok(looksLikePseudo('x <- 1'));
    assert.ok(looksLikePseudo('if a > b then'));
    assert.ok(looksLikePseudo('while x < 3 do\n x <- x + 1\nend while'));
    assert.ok(!looksLikePseudo('for i in range(3):\n    print(i)'));
    assert.equal(pseudoToPython(''), '');
});
