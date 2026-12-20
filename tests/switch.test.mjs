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
 * Tests for the Switch / Case block: model, interpreter, layout, outline, strict init, Flowgorithm export and codegen.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {copyBlock, createBlock, createProgram} from '../amd/src/model.js';
import {splitCaseValues} from '../amd/src/expr.js';
import {execute, runSync} from '../amd/src/interpreter.js';
import {layoutFunction} from '../amd/src/layout-lazy.js';
import {outlineItems} from '../amd/src/outline-lazy.js';
import {unsetReads} from '../amd/src/initcheck-lazy.js';
import {exportFprg, importFprg} from '../amd/src/flowgorithm-lazy.js';
import {generate, languages} from '../amd/src/codegen.js';

const dayProgram = () => {
    const p = createProgram('Days');
    p.functions[0].body = [
        createBlock('declare', {name: 'd', varType: 'Integer'}),
        createBlock('declare', {name: 'kind', varType: 'String'}),
        createBlock('input', {target: 'd'}),
        createBlock('switch', {
            expr: 'd',
            cases: [
                {value: '1, 2, 3, 4, 5', body: [createBlock('assign', {target: 'kind', expr: '"Workday"'})]},
                {value: '6, 7', body: [createBlock('assign', {target: 'kind', expr: '"Weekend"'})]},
            ],
            'default': [createBlock('assign', {target: 'kind', expr: '"Invalid"'})],
        }),
        createBlock('output', {expr: 'kind'}),
    ];
    return p;
};

test('splitCaseValues splits comma-separated expressions while respecting quotes and parentheses', () => {
    assert.deepEqual(splitCaseValues('1, 2, 3'), ['1', '2', '3']);
    assert.deepEqual(splitCaseValues('"a, b", "c"'), ['"a, b"', '"c"']);
    assert.deepEqual(splitCaseValues('f(1, 2), g(3)'), ['f(1, 2)', 'g(3)']);
    assert.deepEqual(splitCaseValues('  '), []);
});

test('switch runs matching single and multi-value cases and default branch', () => {
    const p = dayProgram();
    assert.equal(runSync(p, ['3']), 'Workday\n');
    assert.equal(runSync(p, ['6']), 'Weekend\n');
    assert.equal(runSync(p, ['9']), 'Invalid\n');
});

test('switch emits branch events with case index or default', () => {
    const p = dayProgram();
    const sw = p.functions[0].body[3];
    const run = (input) => {
        const gen = execute(p);
        const branches = [];
        let r = gen.next();
        while (!r.done) {
            if (r.value.event === 'branch') {
                branches.push(r.value);
            }
            r = gen.next(r.value.event === 'input' ? input : undefined);
        }
        return branches;
    };
    assert.equal(run('7')[0].branch, '1');
    assert.equal(run('7')[0].id, sw.id);
    assert.equal(run('0')[0].branch, 'default');
});

test('break inside a switch inside a loop breaks out of the loop', () => {
    const p = createProgram('LoopSwitch');
    p.functions[0].body = [
        createBlock('declare', {name: 'i', varType: 'Integer'}),
        createBlock('for', {
            variable: 'i', start: '1', end: '5', step: '1',
            body: [
                createBlock('switch', {
                    expr: 'i',
                    cases: [
                        {value: '3', body: [createBlock('break')]},
                    ],
                    'default': [createBlock('output', {expr: 'i'})],
                }),
            ],
        }),
    ];
    assert.equal(runSync(p), '1\n2\n');
});

test('copyBlock deeply copies switch cases and default with new ids', () => {
    const p = dayProgram();
    const orig = p.functions[0].body[3];
    const copy = copyBlock(orig);
    assert.notEqual(copy.id, orig.id);
    assert.equal(copy.cases.length, 2);
    assert.notEqual(copy.cases[0].body[0].id, orig.cases[0].body[0].id);
    assert.notEqual(copy.default[0].id, orig.default[0].id);
});

test('layout, outline and strict initcheck handle switch blocks', () => {
    const p = dayProgram();
    const lay = layoutFunction(p.functions[0]);
    const sw = p.functions[0].body[3];
    const keys = new Set(lay.items.filter((i) => i.branch).map((i) => i.branch));
    assert.ok(keys.has(`${sw.id}:0`));
    assert.ok(keys.has(`${sw.id}:1`));
    assert.ok(keys.has(`${sw.id}:default`));

    const items = outlineItems(p);
    const swItem = items[0].children[3];
    assert.equal(swItem.children.length, 3);
    assert.equal(swItem.children[0].text, '1, 2, 3, 4, 5');

    // All branches assign kind, so initcheck should report no uninitialized variables.
    assert.deepEqual(unsetReads(p.functions[0]), []);
    // Removing default assignment makes kind potentially uninitialized.
    p.functions[0].body[3].default = [];
    assert.deepEqual(unsetReads(p.functions[0]), ['kind']);
});

test('Flowgorithm export lowers switch to nested If blocks with a warning and preserves output', () => {
    const p = dayProgram();
    const warnings = [];
    const xml = exportFprg(p, warnings);
    assert.ok(warnings.some((w) => /Switch/i.test(w)));
    const {program: back} = importFprg(xml);
    assert.equal(runSync(back, ['3']), 'Workday\n');
    assert.equal(runSync(back, ['7']), 'Weekend\n');
    assert.equal(runSync(back, ['0']), 'Invalid\n');
});

test('codegen generates valid code for switch in all 14 languages', () => {
    const p = dayProgram();
    for (const lang of languages) {
        const code = generate(lang, p);
        assert.ok(code.length > 20, `Empty code for ${lang}`);
    }
    assert.match(generate('pseudo', p), /SWITCH d/);
    assert.match(generate('c', p), /switch \(d\)/);
    assert.match(generate('pascal', p), /case d of/);
    assert.match(generate('vb', p), /Select Case d/);
    assert.match(generate('go', p), /switch d \{/);
    assert.match(generate('rust', p), /match d \{/);
    assert.match(generate('kotlin', p), /when \(d\) \{/);
});
