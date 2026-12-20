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
 * Tests of the call tree: the call and return events of the interpreter (execute with calls), the tree built from
 * them, the repeated calls and the layout, with the recursion templates.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgram} from '../amd/src/model.js';
import {execute, runSync} from '../amd/src/interpreter.js';
import {CallTreeModel, MAX_NODES, layoutTree, memoSkips, usesCalls} from '../amd/src/calltree-lazy.js';
import {TEMPLATES} from '../amd/src/templates-lazy.js';

const template = (id) => TEMPLATES.find((t) => t.id === id).build();

/**
 * All events of a run (inputs answered from a list).
 *
 * @param {Object} program
 * @param {Object} opts options of execute
 * @param {string[]} inputs
 * @returns {Array}
 */
const events = (program, opts = {}, inputs = []) => {
    const out = [];
    const gen = execute(program, opts);
    let res = gen.next();
    while (!res.done) {
        out.push(res.value);
        res = gen.next(res.value.event === 'input' ? inputs.shift() : undefined);
    }
    return out;
};

const treeOf = (program, inputs) => {
    const m = new CallTreeModel();
    events(program, {calls: true}, inputs).forEach((ev) => m.apply(ev));
    return m;
};

test('without the calls option the interpreter sends no call events', () => {
    const evs = events(template('factorial_rec'), {}, ['3']);
    assert.ok(!evs.some((e) => e.event === 'call' || e.event === 'return'));
});

test('call and return events come in pairs with the arguments and the returned value', () => {
    const evs = events(template('factorial_rec'), {calls: true}, ['3']).filter((e) => ['call', 'return'].includes(e.event));
    assert.deepEqual(evs.map((e) => (e.event === 'call' ? `${e.name}(${e.args.join(',')})@${e.depth}` : `=${e.value}`)),
        ['Main()@1', 'Fact(3)@2', 'Fact(2)@3', 'Fact(1)@4', '=1', '=2', '=6', '=null']);
});

test('the tree of Fact(4) is a chain with the values going back', () => {
    const m = treeOf(template('factorial_rec'), ['4']);
    assert.equal(m.root.label, 'Main()');
    assert.equal(m.count, 4);
    assert.equal(m.repeated, 0);
    assert.equal(m.deepest, 4);
    let node = m.root.children[0];
    const values = [];
    while (node) {
        values.push(`${node.label}=${node.value}`);
        node = node.children[0];
    }
    assert.deepEqual(values, ['Fact(4)=24', 'Fact(3)=6', 'Fact(2)=2', 'Fact(1)=1']);
    assert.equal(m.path.length, 0);
});

test('Fib(5) makes 15 calls, 9 of them again with the same argument', () => {
    const m = treeOf(template('fibonacci_rec'), ['5']);
    assert.equal(m.count, 15);
    assert.equal(m.repeated, 9);
    assert.equal(m.root.children[0].value, '5');
    assert.ok(m.isRepeated(m.root.children[0].children[1])); // Fib(3) also under Fib(4).
    assert.ok(!m.isRepeated(m.root.children[0])); // Fib(5) only once.
});

test('the running call is the last on the path while stepping', () => {
    const m = new CallTreeModel();
    const gen = execute(template('fibonacci_rec'), {calls: true});
    let res = gen.next();
    let seen = null;
    while (!res.done) {
        const ev = res.value;
        m.apply(ev);
        if (ev.event === 'step' && m.current && m.current.label === 'Fib(1)' && !seen) {
            seen = m.path.filter(Boolean).map((n) => n.label);
        }
        res = gen.next(ev.event === 'input' ? '3' : undefined);
    }
    assert.deepEqual(seen, ['Main()', 'Fib(3)', 'Fib(2)', 'Fib(1)']);
});

test('Hanoi with 3 disks: 15 calls of Move, 7 moves written', () => {
    const p = template('hanoi');
    const m = treeOf(p, ['3']);
    assert.equal(m.count, 15);
    const out = runSync(p, ['3']);
    assert.equal(out.split('\n').filter((l) => l.startsWith('Disk')).length, 7);
    assert.match(out, /Disk 3: A -> C/);
});

test('a very large tree draws only the first calls and counts the rest', () => {
    const m = treeOf(template('fibonacci_rec'), ['12']);
    assert.equal(m.count, 465);
    assert.equal(m.hidden, m.count - MAX_NODES);
    let drawn = -1;
    const visit = (n) => {
        drawn++;
        n.children.forEach(visit);
    };
    visit(m.root);
    assert.equal(drawn, MAX_NODES);
});

test('layout: leaves side by side, parents above the middle of their calls', () => {
    const m = treeOf(template('fibonacci_rec'), ['3']);
    const {nodes, width, height} = layoutTree(m.root, 100);
    assert.equal(nodes.length, 6);
    const leaves = nodes.filter((i) => !i.node.children.length);
    assert.equal(width, leaves.length * 100);
    assert.equal(height, 4 * 56);
    const fib3 = nodes.find((i) => i.node.label === 'Fib(3)');
    const kids = nodes.filter((i) => i.parent === fib3);
    assert.equal(fib3.x, (kids[0].x + kids[1].x) / 2);
});

test('the call tree is offered only for an algorithm with more than one function', () => {
    assert.equal(usesCalls(createProgram()), false);
    assert.equal(usesCalls(template('hanoi')), true);
});

test('each call node keeps its local variables and call stack for inspection', () => {
    const m = treeOf(template('factorial_rec'), ['4']);
    const main = m.root;
    const f4 = main.children[0];
    const f3 = f4.children[0];
    const f1 = f3.children[0].children[0];
    assert.deepEqual(main.stack, ['Main()']);
    assert.deepEqual(f4.stack, ['Main()', 'Fact(4)']);
    assert.deepEqual(f1.stack, ['Main()', 'Fact(4)', 'Fact(3)', 'Fact(2)', 'Fact(1)']);
    assert.equal(main.vars.find((v) => v.name.toLowerCase() === 'n').value, 4);
    assert.equal(f4.vars.find((v) => v.name.toLowerCase() === 'n').value, 4);
    assert.equal(f3.vars.find((v) => v.name.toLowerCase() === 'n').value, 3);
    assert.equal(f1.vars.find((v) => v.name.toLowerCase() === 'n').value, 1);
});

test('stepping updates only the running frame variables while keeping parent frames intact', () => {
    const m = new CallTreeModel();
    const gen = execute(template('factorial_rec'), {calls: true});
    let res = gen.next();
    let midState = null;
    while (!res.done) {
        const ev = res.value;
        m.apply(ev);
        if (ev.event === 'step' && m.current && m.current.label === 'Fact(2)' && !midState) {
            midState = {
                mainN: m.root.vars.find((v) => v.name.toLowerCase() === 'n')?.value,
                f3N: m.root.children[0].vars.find((v) => v.name.toLowerCase() === 'n')?.value,
                f2N: m.current.vars.find((v) => v.name.toLowerCase() === 'n')?.value,
            };
        }
        res = gen.next(ev.event === 'input' ? '3' : undefined);
    }
    assert.deepEqual(midState, {mainN: 3, f3N: 3, f2N: 2});
});

test('remembering results skips the calls made again with the arguments of a finished call', () => {
    const m = treeOf(template('fibonacci_rec'), ['5']);
    const all = [];
    const walk = (n) => {
        all.push(n);
        n.children.forEach(walk);
    };
    walk(m.root);
    const {hits, saved} = memoSkips(m.root);
    assert.equal(all.length, 16, 'Main and the 15 calls of fib(5)');
    // The calls that remain: each distinct call once, and the calls answered from memory.
    const kept = all.filter((n) => !saved.has(n));
    assert.equal(kept.length - hits.size, 7, 'Main and six different calls are computed');
    assert.ok(hits.size >= 3);
    hits.forEach((n) => assert.ok(!saved.has(n)));
    // No call under a call answered from memory stays.
    hits.forEach((n) => n.children.forEach((c) => assert.ok(saved.has(c))));
    assert.equal(memoSkips(null).saved.size, 0);
});
