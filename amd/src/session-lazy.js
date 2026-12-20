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
 * One run of an algorithm in the editor or the viewer: pacing (Run, Step, breakpoints), input that is asked again
 * when it does not fit the type, the steps for the trace table, the status and what a screen reader hears.
 *
 * @module tiny_algorithm/session-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {execute, parseInputValue} from './interpreter';
import {findBlock} from './model';
import {labelOf} from './layout-lazy';
import {errorText, t} from './strings';
import {unsetReads} from './initcheck-lazy';

/** Most steps the trace table keeps. */
export const MAX_TRACE = 2000;

/** Steps a repeat (step back) goes through before it lets the browser draw. */
const REPLAY_CHUNK = 20000;

/**
 * Text of a block for the trace table and the screen reader.
 *
 * @param {Object} program algorithm
 * @param {string} id block id
 * @returns {string}
 */
export const blockLabel = (program, id) => {
    const found = findBlock(program, id);
    return found ? labelOf(found.block) : '';
};

/**
 * What deserves a warning before the algorithm runs: functions that may end without returning their value, and
 * blocks after a Break, Continue or Return that never run.
 *
 * @param {Object} program algorithm
 * @returns {string[]} messages
 */
export const checkProgram = (program) => {
    const jumps = ['break', 'continue', 'return'];
    let unreachable = 0;
    const visit = (list) => {
        let jumped = false;
        (list || []).forEach((b) => {
            if (jumped) {
                unreachable++;
            }
            jumped = jumped || jumps.includes(b.type);
            ['then', 'else', 'body'].forEach((k) => visit(b[k]));
        });
    };
    // A list always returns when one of its blocks does: a Return, or an If whose two branches both always return.
    const returns = (b) => b.type === 'return' || (b.type === 'if' && always(b.then) && always(b.else));
    const always = (list) => (list || []).some(returns);
    // Names declared by more than one Declare block (or a parameter and a Declare) of a function.
    const twice = (f) => {
        const seen = new Map((f.params || []).map((p) => [String(p.name).toLowerCase(), 1]));
        const names = [];
        const count = (list) => (list || []).forEach((b) => {
            if (b.type === 'declare') {
                String(b.name).split(',').map((s) => s.trim()).filter(Boolean).forEach((name) => {
                    const key = name.toLowerCase();
                    seen.set(key, (seen.get(key) || 0) + 1);
                    if (seen.get(key) === 2) {
                        names.push(name);
                    }
                });
            }
            ['then', 'else', 'body'].forEach((k) => count(b[k]));
        });
        count(f.body);
        return names;
    };
    const messages = [];
    program.functions.forEach((f, i) => {
        visit(f.body);
        if (i > 0 && f.returnType && !always(f.body)) {
            messages.push(t('noreturn', {name: f.name}));
        }
        const names = twice(f);
        if (names.length) {
            messages.push(t('redeclared', {name: f.name, names: names.join(', ')}));
        }
        const unset = unsetReads(f);
        if (unset.length) {
            const key = program.strictInit === true ? 'noinitwarnstrict' : 'noinitwarn';
            messages.push(t(key, {name: f.name, names: unset.join(', ')}));
        }
    });
    if (unreachable) {
        messages.push(t('unreachable', {count: String(unreachable)}));
    }
    return messages;
};

/**
 * Wait before the next step: until Step (or Continue) is pressed, or the time of the speed slider has passed.
 *
 * @param {Object} run the run
 * @param {number} delay milliseconds when running
 * @returns {Promise}
 */
const waitNext = (run, delay) => new Promise((resolve) => {
    run.wake = resolve;
    if (!run.stepMode) {
        run.timer = setTimeout(resolve, delay);
    }
}).then(() => {
    clearTimeout(run.timer);
    run.wake = null;
    return null;
});

/**
 * Ask for an input value until it fits the type of the variable (or the run is stopped).
 *
 * @param {Object} ui the widget
 * @param {Object} run the run
 * @param {Object} ev input event of the interpreter
 * @returns {Promise<?string>}
 */
const askValue = async(ui, run, ev) => {
    let hint = '';
    for (;;) {
        // While a value is asked, Run and Step wait for it (only Stop and Reset end the question).
        run.asking = true;
        const value = await ui.ask(ev, hint);
        run.asking = false;
        if (run.stopped || value === null) {
            return null;
        }
        try {
            parseInputValue(value, ev.type);
            return value;
        } catch (e) {
            hint = t(`inputhint${String(ev.type).toLowerCase()}`);
        }
    }
};

/**
 * Run an algorithm in a widget.
 *
 * The widget (ui) gives: program, breakpoints (a Set of block ids), delay(), highlight(id), branch(ev),
 * watch(vars, stack), output(text), info(text), error(text, id), ask(ev, hint) (a Promise of the text, null when
 * stopped), status(state, step) and announce(text); given(ev, value) (optional) shows an input value that a replay
 * entered by itself; arrays(ev) (optional) draws the arrays of a step (the interpreter then tracks them); calls(ev)
 * (optional) takes the call and return events and draws the call tree on a step and at the end.
 *
 * Step back: the run is deterministic (Random has a seed, the input values are kept), so a run can be repeated up to
 * any step. A run with until = N goes through steps 1 to N - 1 at once, without pauses and without drawing (the
 * console, the turtle and the files are filled), takes the inputs from replay, and pauses at step N.
 *
 * @param {Object} ui the widget
 * @param {Object} run {stepMode, stopped, wake, timer}; Step and Stop of the widget change it. Also: seed (kept from
 *     an earlier run, else chosen here), until and replay (a repeat), and the run fills in steps, inputs (the values
 *     entered, in order) and horizon (the last step known: the end of the earlier run, or the step where a new value
 *     was entered)
 * @returns {Promise<Array>} the steps for the trace table
 */
/** Most characters of the output a screen reader hears at the end of a run (the end of the output). */
export const OUTPUT_ANNOUNCED = 300;

/** Most changed variables a screen reader hears after a step. */
export const MAX_CHANGED = 3;

/**
 * A value as a screen reader says it: numbers and text as they are, an array as its elements.
 *
 * @param {*} v value of a variable
 * @returns {string}
 */
const said = (v) => (Array.isArray(v) ? `[${v.slice(0, 8).map(said).join(', ')}${v.length > 8 ? ', …' : ''}]` : String(v));

/**
 * The variables whose value is not what it was at the last step, as "name = value" (at most MAX_CHANGED).
 *
 * @param {?Array<{name: string, value: *}>} before variables of the last step, null at the first step
 * @param {Array<{name: string, value: *}>} after variables of this step
 * @returns {string[]}
 */
export const changedVars = (before, after) => {
    if (!before) {
        return [];
    }
    const was = new Map(before.map((v) => [v.name, said(v.value)]));
    return (after || []).filter((v) => was.has(v.name) && was.get(v.name) !== said(v.value))
        .slice(0, MAX_CHANGED).map((v) => `${v.name} = ${said(v.value)}`);
};

/**
 * What a screen reader hears at the end of a run: Finished, and the output (its end when it is long).
 *
 * @param {string} end Finished or Stopped
 * @param {string} written the end of the output
 * @returns {string}
 */
export const outputAnnouncement = (end, written) => {
    const text = written.replace(/\s+/g, ' ').trim();
    return text ? `${end} ${t('outputannounce', {text})}` : end;
};

export const runSession = async(ui, run) => {
    const program = ui.program;
    const trace = [];
    const state = {steps: 0, lastId: null};
    const row = () => trace[trace.length - 1];
    if (!run.seed) {
        run.seed = 1 + Math.floor(Math.random() * 2147483645);
    }
    run.inputs = [];
    run.horizon = run.horizon || 0;
    const replay = run.replay || [];
    // Steps before until are only repeated.
    const fast = () => Boolean(run.until) && state.steps < run.until;
    // The variables of the last step, to tell a screen reader what a step changed.
    let lastVars = null;
    const onStep = (ev) => {
        state.steps++;
        run.steps = state.steps;
        run.horizon = Math.max(run.horizon, state.steps);
        state.lastId = ev.id;
        const found = findBlock(program, ev.id);
        const label = found ? labelOf(found.block) : '';
        if (trace.length < MAX_TRACE) {
            trace.push({step: state.steps, id: ev.id, kind: found ? found.block.type : '', label, vars: ev.vars, output: ''});
        } else {
            run.traceCut = true;
        }
        if (fast()) {
            if (ui.calls) {
                ui.calls({...ev, fast: true});
            }
            // A long repeat lets the page breathe now and then (and Stop or Reset work).
            return state.steps % REPLAY_CHUNK ? null : new Promise((resolve) => setTimeout(resolve, 0));
        }
        ui.highlight(ev.id);
        ui.watch(ev.vars, ev.stack);
        if (ui.arrays) {
            ui.arrays(ev);
        }
        if (ui.calls) {
            ui.calls(ev);
        }
        if (run.until && state.steps === run.until) {
            run.stepMode = true;
        } else if (!run.stepMode && ui.breakpoints.has(ev.id)) {
            run.stepMode = true;
            ui.info(t('breakpointhit', {block: label}));
        }
        ui.status(run.stepMode ? 'paused' : 'running', state.steps);
        if (run.stepMode) {
            const changed = changedVars(lastVars, ev.vars);
            ui.announce(`${t('stepannounce', {step: state.steps, block: label})}${changed.length ?
                ` ${t('stepchanged', {vars: changed.join(', ')})}` : ''}`);
            lastVars = ev.vars;
        } else {
            lastVars = null;
        }
        return waitNext(run, ui.delay());
    };
    const onBranch = (ev) => {
        if (!fast()) {
            ui.branch(ev);
        }
        if (row() && row().id === ev.id && !['break', 'continue', 'return'].includes(row().kind)) {
            row().branch = ev.taken ? 'T' : 'F';
        }
    };
    // The end of the output, for the screen reader at the end of the run.
    let written = '';
    const onOutput = (ev) => {
        written = (written + ev.text).slice(-OUTPUT_ANNOUNCED);
        ui.output(ev.text);
        if (row()) {
            row().output += ev.text;
        }
    };
    // A repeat enters the values of the run it repeats; a new value makes the later steps unknown.
    const onInput = async(ev) => {
        let value;
        if (fast() && run.inputs.length < replay.length) {
            value = replay[run.inputs.length];
            if (ui.given) {
                ui.given(ev, value);
            }
        } else {
            value = await askValue(ui, run, ev);
            run.horizon = state.steps;
        }
        if (value !== null && value !== undefined) {
            run.inputs.push(value);
        }
        if (row()) {
            row().input = value;
        }
        return value;
    };
    const handlers = {
        branch: onBranch,
        output: onOutput,
        done: (ev) => {
            ui.watch(ev.vars, []);
            if (ui.arrays) {
                ui.arrays(ev);
            }
            if (ui.calls) {
                ui.calls(ev);
            }
            trace.after = ev.vars;
        },
        call: (ev) => ui.calls && ui.calls(ev),
        'return': (ev) => ui.calls && ui.calls(ev),
        turtle: (ev) => ui.turtle && ui.turtle(ev),
        file: (ev) => ui.file && ui.file(ev),
    };
    ui.status('running', 0);
    checkProgram(program).forEach((message) => ui.info(`⚠ ${message}`));
    try {
        const gen = execute(program, {seed: run.seed, track: Boolean(ui.arrays), calls: Boolean(ui.calls)});
        let res = gen.next();
        while (!res.done && !run.stopped) {
            const ev = res.value;
            let value;
            if (ev.event === 'step') {
                const wait = onStep(ev);
                if (wait) {
                    await wait;
                }
            } else if (ev.event === 'input') {
                value = await onInput(ev);
            } else if (handlers[ev.event]) {
                handlers[ev.event](ev);
            }
            if (!run.stopped) {
                res = gen.next(value);
            }
        }
        const end = run.stopped ? 'stopped' : 'finished';
        ui.status(run.stopped ? 'stopped' : 'done', state.steps);
        if (!run.clear) {
            ui.info(t(end));
        }
        ui.announce(outputAnnouncement(t(end), written));
    } catch (err) {
        ui.status('error', state.steps);
        ui.error(errorText(err), state.lastId);
        ui.announce(`${t('error')}: ${errorText(err)}`);
    }
    return trace;
};
