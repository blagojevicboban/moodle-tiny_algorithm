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
 * Tests of the Scratch import.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import {importScratch, scratchToPseudo} from '../amd/src/scratchimport-lazy.js';
import {runSync} from '../amd/src/interpreter.js';

/** A project with one sprite whose blocks are given by id. */
const project = (blocks, variables = {}) => JSON.stringify({targets: [{isStage: true, name: 'Stage', variables: {}, blocks: {}},
    {isStage: false, name: 'Sprite1', variables, blocks}]});
const num = (v) => [1, [4, String(v)]];
const str = (v) => [1, [10, String(v)]];
const vr = (name) => [3, [12, name, 'id'], [4, '0']];
const run = async(json, inputs = []) => {
    const r = await importScratch(json);
    assert.deepEqual(r.warnings, []);
    return runSync(r.program, inputs, {seed: 1}).toString();
};

test('ask, set, change, repeat until and say join', async() => {
    const blocks = {
        hat: {opcode: 'event_whenflagclicked', next: 'ask', topLevel: true, inputs: {}, fields: {}},
        ask: {opcode: 'sensing_askandwait', next: 's1', inputs: {QUESTION: str('n?')}, fields: {}},
        s1: {opcode: 'data_setvariableto', next: 's2', inputs: {VALUE: num(0)}, fields: {VARIABLE: ['s', 'a']}},
        s2: {opcode: 'data_setvariableto', next: 'loop', inputs: {VALUE: num(1)}, fields: {VARIABLE: ['i', 'b']}},
        loop: {opcode: 'control_repeat_until', next: 'say', inputs: {CONDITION: [2, 'gt'], SUBSTACK: [2, 'c1']}, fields: {}},
        gt: {opcode: 'operator_gt', inputs: {OPERAND1: vr('i'), OPERAND2: [3, 'ans', num(0)]}, fields: {}},
        ans: {opcode: 'sensing_answer', inputs: {}, fields: {}},
        c1: {opcode: 'data_changevariableby', next: 'c2', inputs: {VALUE: vr('i')}, fields: {VARIABLE: ['s', 'a']}},
        c2: {opcode: 'data_changevariableby', inputs: {VALUE: num(1)}, fields: {VARIABLE: ['i', 'b']}},
        say: {opcode: 'looks_say', inputs: {MESSAGE: [3, 'join', str('')]}, fields: {}},
        join: {opcode: 'operator_join', inputs: {STRING1: str('Sum: '), STRING2: vr('s')}, fields: {}},
    };
    const out = await run(project(blocks, {a: ['s', 0], b: ['i', 0]}), ['4']);
    assert.equal(out.replace(/\s+/g, ' ').trim(), 'n? Sum: 10');
});

test('if else, repeat and a my block with an input', async() => {
    const blocks = {
        hat: {opcode: 'event_whenflagclicked', next: 'rep', topLevel: true, inputs: {}, fields: {}},
        rep: {opcode: 'control_repeat', next: 'call', inputs: {TIMES: num(3), SUBSTACK: [2, 'ie']}, fields: {}},
        ie: {opcode: 'control_if_else', inputs: {CONDITION: [2, 'eq'], SUBSTACK: [2, 'a'], SUBSTACK2: [2, 'b']}, fields: {}},
        eq: {opcode: 'operator_equals', inputs: {OPERAND1: [3, 'mod', num(0)], OPERAND2: num(0)}, fields: {}},
        mod: {opcode: 'operator_mod', inputs: {NUM1: vr('k'), NUM2: num(2)}, fields: {}},
        a: {opcode: 'looks_say', inputs: {MESSAGE: str('even')}, fields: {}},
        b: {opcode: 'looks_say', inputs: {MESSAGE: str('odd')}, fields: {}},
        call: {opcode: 'procedures_call', inputs: {arg1: num(6)},
            mutation: {proccode: 'Square %s', argumentids: '["arg1"]'}, fields: {}},
        def: {opcode: 'procedures_definition', next: 'out', topLevel: true, inputs: {custom_block: [1, 'proto']}, fields: {}},
        proto: {opcode: 'procedures_prototype', inputs: {}, fields: {},
            mutation: {proccode: 'Square %s', argumentnames: '["x"]', argumentids: '["arg1"]'}},
        out: {opcode: 'looks_say', inputs: {MESSAGE: [3, 'mul', str('')]}, fields: {}},
        mul: {opcode: 'operator_multiply', inputs: {NUM1: [3, 'rx', num(0)], NUM2: [3, 'rx2', num(0)]}, fields: {}},
        rx: {opcode: 'argument_reporter_string_number', inputs: {}, fields: {VALUE: ['x', null]}},
        rx2: {opcode: 'argument_reporter_string_number', inputs: {}, fields: {VALUE: ['x', null]}},
    };
    blocks.mod.inputs.NUM1 = vr('i');
    const out = await run(project(blocks));
    assert.equal(out.trim().split(/\s+/).join(','), 'odd,even,odd,36');
});

test('a block with no counterpart stays as a comment and is listed', () => {
    const blocks = {hat: {opcode: 'event_whenflagclicked', next: 'm', topLevel: true, inputs: {}, fields: {}},
        m: {opcode: 'motion_movesteps', inputs: {STEPS: num(10)}, fields: {}}};
    const {code, warnings} = scratchToPseudo(JSON.parse(project(blocks)));
    assert.match(code, /\/\/ motion_movesteps/);
    assert.equal(warnings.length, 1);
});

test('a .sb3 zip (deflated project.json) is read', async() => {
    const blocks = {hat: {opcode: 'event_whenflagclicked', next: 'say', topLevel: true, inputs: {}, fields: {}},
        say: {opcode: 'looks_say', inputs: {MESSAGE: str('hello')}, fields: {}}};
    const data = Buffer.from(project(blocks));
    const packed = zlib.deflateRawSync(data);
    const name = Buffer.from('project.json');
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(0, 42);
    const entry = Buffer.concat([local, name, packed]);
    const dir = Buffer.concat([central, name]);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(1, 10);
    eocd.writeUInt32LE(dir.length, 12);
    eocd.writeUInt32LE(entry.length, 16);
    const zip = new Uint8Array(Buffer.concat([entry, dir, eocd]));
    const r = await importScratch(zip);
    assert.equal(runSync(r.program, [], {seed: 1}).toString().trim(), 'hello');
});

test('VS Code .sb3 ask-prompt pattern ("n?" + set n to answer) collapses to clean read without extra prompt', async() => {
    const blocks = {
        hat: {opcode: 'event_whenflagclicked', next: 'ask', topLevel: true, inputs: {}, fields: {}},
        ask: {opcode: 'sensing_askandwait', next: 'setn', inputs: {QUESTION: str('n?')}, fields: {}},
        setn: {opcode: 'data_setvariableto', next: 'say', inputs: {VALUE: [3, 'ans', num(0)]}, fields: {VARIABLE: ['n', 'v1']}},
        ans: {opcode: 'sensing_answer', inputs: {}, fields: {}},
        say: {opcode: 'looks_say', inputs: {MESSAGE: [3, 'dbl', num(0)]}, fields: {}},
        dbl: {opcode: 'operator_multiply', inputs: {NUM1: vr('n'), NUM2: num(2)}, fields: {}},
    };
    const out = await run(project(blocks, {v1: ['n', 0]}), ['7']);
    assert.equal(out.trim(), '14');
});

test('variable type inference uses initial values from project.json (string, real)', () => {
    const blocks = {
        hat: {opcode: 'event_whenflagclicked', next: 'say', topLevel: true, inputs: {}, fields: {}},
        say: {opcode: 'looks_say', inputs: {MESSAGE: vr('msg')}, fields: {}},
    };
    const {code} = scratchToPseudo(JSON.parse(project(blocks, {v1: ['msg', 'hello'], v2: ['ratio', '3.5']})));
    assert.match(code, /string msg/);
    assert.match(code, /real ratio/);
});

test('a project with no script is refused', async() => {
    await assert.rejects(() => importScratch(project({})));
    await assert.rejects(() => importScratch('not json'));
});
