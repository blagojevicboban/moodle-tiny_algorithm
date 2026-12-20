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
 * Tests for JavaScript code-to-diagram importer.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {importJavaScript, looksLikeJS} from '../amd/src/codeimport_js-lazy.js';
import {runSync} from '../amd/src/interpreter.js';

test('looksLikeJS detects JavaScript code', () => {
    assert.equal(looksLikeJS('let x = 5;\nconsole.log(x);'), true);
    assert.equal(looksLikeJS('function f(n) { return n * 2; }'), true);
    assert.equal(looksLikeJS('x = int(input())\nprint(x)'), false);
});

test('importJavaScript converts loop, input, condition and console.log to a runnable flowchart', () => {
    const js = [
        'let n = Number(prompt("n"));',
        'let s = 0;',
        'for (let i = 1; i <= n; i++) {',
        '    if (i % 2 === 0) {',
        '        s = s + i;',
        '    }',
        '}',
        'console.log(s);',
    ].join('\n');
    const res = importJavaScript(js);
    assert.ok(res.blocks >= 5);
    assert.equal(runSync(res.program, ['6']).trim(), '12');
});
