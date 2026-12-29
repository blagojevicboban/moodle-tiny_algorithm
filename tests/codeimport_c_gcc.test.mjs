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
 * School programs in C as diagrams: the diagram prints what the program compiled with gcc prints (fixtures/c_programs.json),
 * and code without an exact counterpart is always reported.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {importCFamily} from '../amd/src/codeimport_c-lazy.js';
import {runSync} from '../amd/src/interpreter.js';

const {same, reported} = JSON.parse(readFileSync(new URL('./fixtures/c_programs.json', import.meta.url), 'utf8'));

// The width of a field (%5d) is not drawn, so runs of spaces compare as one.
const normal = (text) => text.replace(/ +/g, ' ').trimEnd();

for (const {name, code, inputs, output} of same) {
    test(`C program ${name}: the diagram prints the same as gcc`, () => {
        const {program, warnings} = importCFamily(code);
        assert.deepEqual(warnings, []);
        assert.equal(normal(runSync(program, inputs, {maxSteps: 100000})), normal(output));
    });
}

for (const {name, code} of reported) {
    test(`C code without a counterpart is reported: ${name}`, () => {
        assert.ok(importCFamily(code).warnings.length > 0);
    });
}
