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

/**
 * Tests of the Append call (an array that grows): the interpreter, the Python import of list.append() and the code
 * generation. The PHP interpreter gives the same results (qtype_algorithm tests/fixtures/parity.json).
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {importPython} from '../amd/src/codeimport.js';
import {runProgram} from '../amd/src/tests.js';
import {generate} from '../amd/src/codegen.js';
import {createProgram, createBlock as B} from '../amd/src/model.js';

const run = (program, inputs = '') => runProgram(program, inputs, 'en');
const prog = (...body) => {
    const p = createProgram();
    p.functions[0].body = body;
    return p;
};

test('Append grows an array; the value gets the type of the array', () => {
    const p = prog(B('declare', {name: 'a', varType: 'Integer', size: '0'}), B('call', {expr: 'Append(a, 5)'}),
        B('call', {expr: 'Append(a, 7.9)'}), B('output', {expr: 'Len(a) & " " & a[0] & " " & a[1]', newline: true}));
    const r = run(p);
    assert.equal(r.error, null);
    assert.equal(r.output, '2 5 7\n');
});

test('Append errors: undeclared, a scalar, a bad value, the number of arguments', () => {
    const one = (...body) => run(prog(...body)).error;
    assert.match(one(B('call', {expr: 'Append(zz, 1)'})), /not declared/);
    assert.match(one(B('declare', {name: 'i', varType: 'Integer'}), B('call', {expr: 'Append(i, 1)'})), /not an array/);
    assert.match(one(B('declare', {name: 'a', varType: 'Integer', size: '0'}), B('call', {expr: 'Append(a, "abc")'})),
        /Cannot assign/);
    assert.match(one(B('declare', {name: 'a', varType: 'Integer', size: '0'}), B('call', {expr: 'Append(a)'})), /2 argument/);
});

test('Python: [] and append() make an array that grows, typed from the appended values', () => {
    const src = [
        'a = []', 'n = int(input())', 'for i in range(1, n + 1):', '    a.append(i * 1.5)', 'print(len(a))', 'print(a[1])',
        'names = []', 'names.append("x")', 'names.append("y")', 'print(names[0] + names[1])',
    ].join('\n');
    const r = importPython(src, {name: 'P'});
    assert.deepEqual(r.warnings, []);
    const out = run(r.program, '3');
    assert.equal(out.error, null);
    assert.equal(out.output, '3\n3\nxy\n');
    const decl = r.program.functions[0].body.filter((b) => b.type === 'declare' && b.size === '0');
    assert.deepEqual(decl.map((b) => [b.name, b.varType]), [['a', 'Real'], ['names', 'String']]);
});

test('Python: append() on something that is not a list stays a comment with a warning', () => {
    const r = importPython('z = 5\nz.append(1)\n', {name: 'P', lines: true});
    assert.equal(r.warnings.length, 1);
    assert.equal(r.warnings[0].line, 2);
});

test('code generation: Append in the languages that can grow an array', () => {
    const r = importPython('a = []\na.append(3)\nprint(len(a))\n', {name: 'P'});
    const has = (lang, re) => assert.match(generate(lang, r.program), re, lang);
    has('python', /a\.append\(3\)/);
    has('javascript', /a\.push\(3\)/);
    has('typescript', /a\.push\(3\)/);
    has('php', /\$a\[\] = 3/);
    has('cpp', /a\.push_back\(3\)/);
    has('java', /Arrays\.copyOf\(a, a\.length \+ 1\)/);
    has('csharp', /Array\.Resize\(ref a, a\.Length \+ 1\)/);
    has('pascal', /SetLength\(a, Length\(a\) \+ 1\)/);
});
