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
 * Student workspace (used by filter_algorithm when the teacher lets students edit): the reader view of the student's
 * own copy of the algorithm, an inline editor for that copy, the teacher's tests, full screen and, when allowed,
 * the teacher's solution. The copy is kept in the browser (localStorage) and, with filter_algorithm, on the server, so it
 * follows the student to another device: the newer of the two copies is used.
 *
 * @module tiny_algorithm/workspace
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {AlgorithmEditor} from './editor';
import {AlgorithmRunner} from './runner';
import {TestsPanel} from './tests';
import {cloneProgram, deserialize, serialize} from './model';
import {t as tr} from './strings';
import {openClassView} from './classview';
import {showToast} from './dialog';
import {checkOrder} from './order-lazy';

/** Milliseconds a change waits before the copy is sent to the teacher (the class view). */
const SHARE_DELAY = 1500;

const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class') {
            e.className = v;
        } else if (k.startsWith('on')) {
            e.addEventListener(k.slice(2), v);
        } else if (v !== undefined && v !== null && v !== false) {
            e.setAttribute(k, v === true ? '' : v);
        }
    }
    kids.flat().forEach((c) => e.append(c));
    return e;
};

/**
 * Short hash, so that a changed algorithm or changed tests get a fresh student copy.
 *
 * @param {string} text text to hash
 * @returns {string} hex hash
 */
export const hash = (text) => {
    let h = 7;
    for (let i = 0; i < text.length; i++) {
        h = (h * 31 + text.charCodeAt(i)) % 4294967296;
    }
    return h.toString(16);
};

export class AlgorithmWorkspace {
    /**
     * @param {HTMLElement} host element that receives the widget
     * @param {object} opts
     * @param {Object} opts.starter algorithm the students start from
     * @param {Object} [opts.solution] the teacher's solution, when it differs from the starter
     * @param {Array} [opts.tests] [{inputs, expected}]
     * @param {boolean} [opts.showCode] show the generated code panel
     * @param {boolean} [opts.showWatch] show the variable watch panel
     * @param {boolean} [opts.showSolution] students may open the solution
     * @param {string} [opts.lang] UI language code
     * @param {string|number} [opts.scope] where the algorithm is (context id), part of the storage key
     * @param {Object} [opts.codeConfig] code languages of the site and the course (tiny_algorithm/codelang)
     * @param {Function} [opts.share] sends the student's copy to the class view: (key, JSON or '' when it is back to the
     *     original) => Promise
     * @param {Function} [opts.loadClass] the copies of the class for the teacher: (key) => Promise of the copies
     * @param {Function} [opts.loadMine] the student's own copy on the server: (key) => Promise of {program (JSON or ''),
     *     timemodified (seconds)}
     * @param {{kind: string, check: boolean}} [opts.exercise] a Parsons or fill-the-gaps exercise (tiny_algorithm/exercise);
     *     the starter is then the reader's own arrangement or gaps, and the editor is open from the start
     * @param {string} [opts.key] what tells the exercise apart when the starter differs from reader to reader
     */
    constructor(host, {starter, solution = null, tests = [], showCode = true, showWatch = true, showSolution = false,
            lang = null, scope = '', codeConfig = {}, share = null, loadClass = null, loadMine = null, exercise = null,
            key = null}) {
        this.starter = starter;
        this.solution = solution;
        this.tests = tests;
        this.opts = {lang, showCode, showWatch, fullscreen: false, codeConfig};
        this.lang = lang;
        // The exercise: its starting algorithm and its tests (a changed exercise is a new one).
        this.exercise = exercise;
        this.workKey = `w${hash((key === null ? serialize(starter) : key) + JSON.stringify(tests))}`;
        // Readers who share a browser keep their own arrangement of an exercise.
        const own = key === null ? '' : `_${hash(serialize(starter))}`;
        this.storageKey = `tiny_algorithm_work_${scope}_${this.workKey.slice(1)}${own}`;
        this.share = share;
        this.loadClass = loadClass;
        this.loadMine = loadMine;
        this.work = this.load() || cloneProgram(starter);
        this.editing = Boolean(exercise);
        this.following = null;
        this.remote = {text: '', position: ''};
        this.liveCallback = null;
        this.view = null;
        this.solutionView = null;
        this.build(host, showSolution && solution);
        this.mount();
        // A copy changed before the class view existed (or on another page load) reaches the teacher too.
        if (this.isModified()) {
            this.shareSoon();
        }
        if (this.loadMine) {
            this.ready = this.syncFromServer();
        }
    }

    /**
     * Use the copy the server keeps when it is newer than the copy of this browser (it was changed on another device),
     * or when this browser has none. A copy is never replaced while the student is editing it.
     *
     * @returns {Promise<boolean>} whether the copy of the server was taken
     */
    async syncFromServer() {
        let mine;
        try {
            mine = await this.loadMine(this.workKey);
        } catch (e) {
            return false; // Offline or no access: the copy of this browser stays.
        }
        let program = null;
        try {
            program = mine && mine.program ? JSON.parse(mine.program) : null;
        } catch (e) {
            program = null;
        }
        if (!program || !Array.isArray(program.functions) || (this.editing && !this.exercise) ||
                serialize(program) === serialize(this.work)) {
            return false;
        }
        const time = Number(mine.timemodified) * 1000;
        const local = this.localTime();
        // A copy of this browser from before the times were kept (local 0) is kept as well.
        if (this.isModified() && !(local && time > local)) {
            return false;
        }
        this.work = cloneProgram(program);
        this.store(time);
        this.mount();
        this.note.textContent = this.t('workfromserver');
        this.note.hidden = false;
        if (this.testsPanel) {
            this.testsPanel.markStale();
        }
        return true;
    }

    /** @returns {number} when the copy of this browser was changed (ms), 0 when unknown */
    localTime() {
        try {
            return Number(window.localStorage.getItem(`${this.storageKey}_t`)) || 0;
        } catch (e) {
            return 0;
        }
    }

    /**
     * Keep the copy in this browser with its time (or forget both when it is back to the original).
     *
     * @param {number} time when it was changed (ms)
     */
    store(time) {
        try {
            if (this.isModified()) {
                window.localStorage.setItem(this.storageKey, serialize(this.work));
                window.localStorage.setItem(`${this.storageKey}_t`, String(time));
            } else {
                window.localStorage.removeItem(this.storageKey);
                window.localStorage.removeItem(`${this.storageKey}_t`);
            }
        } catch (e) {
            // Storage can be unavailable (private window, quota); the copy then only lasts for this page.
        }
    }

    /** Send the copy to the class view a moment after the last change. */
    shareSoon() {
        if (!this.share) {
            return;
        }
        clearTimeout(this.shareTimer);
        this.shareTimer = setTimeout(() => {
            const text = this.isModified() ? JSON.stringify(this.work) : '';
            Promise.resolve(this.share(this.workKey, text)).catch(() => null);
        }, SHARE_DELAY);
    }

    t(key) {
        return tr(key, this.lang);
    }

    build(host, canShowSolution) {
        const btn = (key, fn) => el('button', {type: 'button', 'class': 'btn btn-secondary btn-sm', onclick: fn}, this.t(key));
        this.btnEdit = btn('edit', () => this.toggleEdit());
        this.btnReset = btn('resetwork', () => this.resetWork());
        this.btnFull = btn('fullscreen', () => this.toggleFullscreen());
        this.badge = el('span', {'class': 'tiny_algorithm-ws-modified'}, this.t('modified'));
        this.note = el('span', {'class': 'tiny_algorithm-ws-note', role: 'status', hidden: true});
        this.bar = el('div', {'class': 'tiny_algorithm-ws-bar'}, this.btnEdit, this.btnReset, this.btnFull, this.badge,
            this.note);
        if (this.exercise) {
            this.btnEdit.hidden = true;
            if (this.exercise.check && this.solution) {
                this.btnCheck = btn('checkorder', () => this.checkOrder());
                this.bar.prepend(this.btnCheck);
            }
        }
        this.body = el('div', {'class': 'tiny_algorithm-ws-body'});
        this.root = el('div', {'class': 'tiny_algorithm-workspace', onkeydown: (e) => {
            if (e.key === 'Escape' && this.root.classList.contains('tiny_algorithm-fullscreen') && !document.fullscreenElement) {
                this.setFullscreen(false);
            }
        }}, this.bar, this.body);
        if (this.tests.length) {
            this.testsPanel = new TestsPanel(this.root, {tests: this.tests, mode: 'student', lang: this.lang,
                codeConfig: this.opts.codeConfig,
                getProgram: () => this.current()});
        }
        if (this.loadClass) {
            // The teacher: the copies of the class.
            this.bar.append(btn('classwork', () => openClassView(this.root, {load: () => this.loadClass(this.workKey),
                tests: this.tests, lang: this.lang, codeConfig: this.opts.codeConfig})));
        }
        if (canShowSolution) {
            this.btnSolution = btn('showsolution', () => this.toggleSolution());
            this.bar.append(this.btnSolution);
            this.solutionHost = el('div', {'class': 'tiny_algorithm-ws-solution', hidden: true});
            this.root.append(this.solutionHost);
        }
        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement && this.root.classList.contains('tiny_algorithm-fullscreen')) {
                this.setFullscreen(false);
            }
        });
        host.replaceChildren(this.root);
    }

    /** The student's program as it is now (also while the editor is open). */
    current() {
        return this.editing ? this.view.getProgram() : this.work;
    }

    /** Show the student's copy in the reader view or in the editor. */
    mount() {
        if (this.view instanceof AlgorithmEditor) {
            this.view.stop();
        } else if (this.view) {
            this.view.reset();
        }
        this.body.replaceChildren();
        if (this.editing) {
            this.view = new AlgorithmEditor(this.body, {program: cloneProgram(this.work), lang: this.lang,
                codeConfig: this.opts.codeConfig, onChange: (program) => this.save(program), ...this.editorMode()});
        } else {
            const host = el('div');
            this.body.append(host);
            this.view = new AlgorithmRunner(host, this.work, this.opts);
            this.view.onPosition = () => this.notifyLive();
        }
        this.btnEdit.textContent = this.t(this.editing ? 'done' : 'edit');
        this.btnEdit.setAttribute('aria-pressed', this.editing ? 'true' : 'false');
        this.updateModified();
        this.notifyLive();
    }

    /** @returns {Object} what the editor of an exercise allows (nothing more for an ordinary one) */
    editorMode() {
        if (!this.exercise) {
            return {};
        }
        return {parsons: this.exercise.kind === 'parsons', gaps: this.exercise.kind === 'gaps', fileTools: false};
    }

    /** Check order of a Parsons exercise: the blocks that are not in their place are marked until the next drawing. */
    checkOrder() {
        const result = checkOrder(this.current(), this.solution);
        this.body.querySelectorAll('.tiny_algorithm-misplaced').forEach((n) => n.classList.remove('tiny_algorithm-misplaced'));
        result.wrong.forEach((id) => {
            const node = this.body.querySelector(`.tiny_algorithm-node[data-id="${CSS.escape(id)}"]`);
            if (node) {
                node.classList.add('tiny_algorithm-misplaced');
            }
        });
        showToast(this.root, result.wrong.length || result.placed < result.total
            ? tr('orderresult', {placed: String(result.placed), total: String(result.total)}, this.lang)
            : this.t('orderdone'));
    }

    /**
     * What a teacher broadcasts (filter_algorithm/live) and what a student following the teacher is shown.
     *
     * @returns {Object} {editable, getState() => {program (JSON), position}, onChange(callback), apply(program, position),
     *     stop(keep)}
     */
    liveTarget() {
        return {
            editable: true,
            getState: () => ({program: serialize(this.current()),
                position: this.view instanceof AlgorithmRunner ? this.view.position() : null}),
            onChange: (callback) => {
                this.liveCallback = callback;
            },
            apply: (program, position) => this.followRemote(program, position),
            stop: (keep) => this.stopFollowing(keep),
        };
    }

    notifyLive() {
        if (this.liveCallback) {
            this.liveCallback();
        }
    }

    /**
     * Show the teacher's algorithm and step in place of the student's copy, which is not touched.
     *
     * @param {string} text the teacher's algorithm (JSON)
     * @param {?Object} position the step of the teacher's run
     */
    followRemote(text, position) {
        let program;
        try {
            program = deserialize(text);
        } catch (e) {
            return;
        }
        if (!this.following) {
            this.following = {own: cloneProgram(this.current()), editing: this.editing};
            this.setLocked(true);
        }
        const key = JSON.stringify(position || null);
        const same = this.remote.text === text && !this.editing;
        if (!same) {
            this.editing = false;
            this.work = cloneProgram(program);
            this.remote.text = text;
            this.mount();
        } else if (this.remote.position === key) {
            return;
        }
        this.remote.position = key;
        if (this.view instanceof AlgorithmRunner) {
            this.view.follow(position);
        }
    }

    /**
     * Go back to the student's own copy, or keep the teacher's as the student's own.
     *
     * @param {boolean} keep take a copy
     */
    stopFollowing(keep) {
        const own = this.following;
        if (!own) {
            return;
        }
        this.following = null;
        this.remote = {text: '', position: ''};
        this.setLocked(false);
        if (keep) {
            this.store(Date.now());
            this.shareSoon();
            this.testsPanel?.markStale();
        } else {
            this.work = own.own;
        }
        this.editing = Boolean(this.exercise);
        this.mount();
    }

    /**
     * The student cannot edit, reset or open the solution while following the teacher.
     *
     * @param {boolean} on
     */
    setLocked(on) {
        this.btnEdit.disabled = on;
        if (this.btnCheck) {
            this.btnCheck.disabled = on;
        }
        if (this.btnSolution) {
            this.btnSolution.disabled = on;
        }
        this.root.classList.toggle('tiny_algorithm-following', on);
    }

    toggleEdit() {
        if (this.editing) {
            this.work = this.view.getProgram();
        }
        this.editing = !this.editing;
        this.mount();
    }

    isModified() {
        return serialize(this.work) !== serialize(this.starter);
    }

    updateModified() {
        const modified = this.isModified();
        this.badge.hidden = !modified;
        this.btnReset.disabled = !modified || Boolean(this.following);
    }

    /** Previously saved copy of this student, or null. */
    load() {
        try {
            const text = window.localStorage.getItem(this.storageKey);
            return text ? deserialize(text) : null;
        } catch (e) {
            return null;
        }
    }

    /**
     * Keep the student's copy (or forget it when it is back to the original).
     *
     * @param {Object} program the edited program
     */
    save(program) {
        // The editor also draws again during Run and Step: only a real change makes the test results old.
        const changed = serialize(program) !== serialize(this.work);
        this.work = cloneProgram(program);
        if (changed || !this.isModified()) {
            this.store(Date.now());
        }
        if (changed) {
            this.note.hidden = true;
        }
        if (this.testsPanel && changed) {
            this.testsPanel.markStale();
        }
        if (changed) {
            this.shareSoon();
            this.notifyLive();
        }
        this.updateModified();
    }

    resetWork() {
        // eslint-disable-next-line no-alert
        if (!window.confirm(this.t('resetconfirm'))) {
            return;
        }
        this.save(this.starter);
        this.mount();
    }

    toggleSolution() {
        const show = this.solutionHost.hidden;
        // eslint-disable-next-line no-alert
        if (show && !this.solutionView && !window.confirm(this.t('solutionconfirm'))) {
            return;
        }
        if (show && !this.solutionView) {
            const host = el('div');
            this.solutionHost.append(el('strong', {}, this.t('solution')), host);
            this.solutionHost.hidden = false;
            this.solutionView = new AlgorithmRunner(host, this.solution, this.opts);
        }
        this.solutionHost.hidden = !show;
        this.btnSolution.textContent = this.t(show ? 'hidesolution' : 'showsolution');
    }

    /** Full screen through the browser when possible, otherwise by covering the window. */
    toggleFullscreen() {
        const on = !this.root.classList.contains('tiny_algorithm-fullscreen');
        if (on && this.root.requestFullscreen) {
            this.root.requestFullscreen().catch(() => null);
        } else if (!on && document.fullscreenElement === this.root) {
            document.exitFullscreen().catch(() => null);
        }
        this.setFullscreen(on);
    }

    setFullscreen(on) {
        this.root.classList.toggle('tiny_algorithm-fullscreen', on);
        this.btnFull.textContent = this.t(on ? 'exitfullscreen' : 'fullscreen');
        this.btnFull.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (on) {
            this.root.setAttribute('tabindex', '-1');
            this.root.focus();
        } else {
            this.root.removeAttribute('tabindex');
        }
        requestAnimationFrame(() => this.view && this.view.zoom && this.view.zoom.autoFit());
    }
}
