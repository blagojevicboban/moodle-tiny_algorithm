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
 * Modal dialog hosting the algorithm editor, and insertion of the result into TinyMCE.
 *
 * @module tiny_algorithm/ui-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {getCodeConfig} from './options-lazy';
import Modal from 'core/modal';
import ModalEvents from 'core/modal_events';
import {saveCancelPromise} from 'core/notification';
import {getString, getStrings} from 'core/str';
import {getFilePicker} from 'editor_tiny/options';
import uploadFile from 'editor_tiny/uploader';
import {
    component, dataAttribute, runAttribute, codeAttribute, watchAttribute, editAttribute, solutionAttribute, testsAttribute,
    showSolutionAttribute, imageClass,
} from './common-lazy';
import {AlgorithmEditor} from './editor';
import {embedAttributes, imageClasses, restoreAttributes} from './embed';
import {openExerciseDialog} from './exercisedialog-lazy';
import {
    MAX_GAPS, buildExercise, exerciseAttribute, exerciseClasses, exerciseOf, parseChoices, stringifyChoices,
} from './exercise-lazy';
import {load as loadStrings} from './langstrings';
import {createProgram, deserialize, serialize, walk} from './model';
import {extractModel, renderProgram} from './render';
import {TestsPanel, deserializeTests, serializeTests} from './tests';
import {openMutationReport} from './mutate';

const svgToDataUri = (svg) => {
    const bytes = new TextEncoder().encode(svg);
    let bin = '';
    bytes.forEach((b) => {
        bin += String.fromCharCode(b);
    });
    return `data:image/svg+xml;base64,${btoa(bin)}`;
};

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * Load the model stored in an existing algorithm image (attribute first, embedded SVG metadata second).
 *
 * @param {HTMLImageElement} img algorithm image
 */
const loadModel = (img) => {
    try {
        if (img.hasAttribute(dataAttribute)) {
            return deserialize(img.getAttribute(dataAttribute));
        }
        const m = /^data:image\/svg\+xml;base64,(.+)$/.exec(img.getAttribute('src') || '');
        return m ? extractModel(atob(m[1])) : null;
    } catch (e) {
        return null;
    }
};

/**
 * Load the teacher's solution of an existing algorithm image, when it differs from what students start from.
 *
 * @param {HTMLImageElement} img algorithm image
 */
const loadSolution = (img) => {
    try {
        return img.hasAttribute(solutionAttribute) ? deserialize(img.getAttribute(solutionAttribute)) : null;
    } catch (e) {
        return null;
    }
};

/**
 * The data-algorithm attributes of the image.
 *
 * @param {object} o
 * @param {Object} o.program algorithm shown (and, when editable, the students' starting point)
 * @param {Object} [o.solution] teacher's solution, when students start from a separate template
 * @param {Array} [o.tests] tests with expected outputs
 * @param {object} o.flags interactive, showCode, showWatch, editable, showSolution
 * @param {string} [o.choices] what the teacher chose for an exercise (tiny_algorithm/exercise)
 * @returns {Object<string, string>}
 */
const imageAttributes = ({program, solution = null, tests = [], flags, choices = ''}) => {
    const attrs = {[dataAttribute]: serialize(program)};
    if (choices) {
        attrs[exerciseAttribute] = choices;
    }
    if (flags.interactive || flags.editable) {
        attrs[runAttribute] = '1';
    }
    if (!flags.showCode) {
        attrs[codeAttribute] = '0';
    }
    if (!flags.showWatch) {
        attrs[watchAttribute] = '0';
    }
    if (flags.editable) {
        attrs[editAttribute] = '1';
        if (solution) {
            attrs[solutionAttribute] = serialize(solution);
            if (flags.showSolution) {
                attrs[showSolutionAttribute] = '1';
            }
        }
        if (tests.length) {
            attrs[testsAttribute] = serializeTests(tests);
        }
    }
    return attrs;
};

/**
 * Can the SVG be stored as a file of the text (the editor has a file area with the upload repository)?
 *
 * @param {TinyMCE} editor
 * @returns {boolean}
 */
const canUpload = (editor) => {
    try {
        const picker = getFilePicker(editor, 'image');
        return Boolean(picker && picker.itemid && Object.values(picker.repositories || {}).some((r) => r.type === 'upload'));
    } catch (e) {
        return false;
    }
};

/**
 * Source of the image: a file in the editor's file area where possible (it survives Moodle's HTML cleaning), else a data URI.
 *
 * @param {TinyMCE} editor
 * @param {string} svg
 * @param {string} name algorithm name
 * @returns {Promise<string>}
 */
const imageSource = async(editor, svg, name) => {
    if (canUpload(editor)) {
        const base = (name || '').normalize('NFKD').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
        try {
            return await uploadFile(editor, 'image', new Blob([svg], {type: 'image/svg+xml'}), `${base || 'algorithm'}.svg`,
                () => null);
        } catch (e) {
            // A failed upload (quota, file type not allowed) falls back to the data URI.
        }
    }
    return svgToDataUri(svg);
};

/**
 * HTML of the algorithm image. Everything the viewer needs is in the SVG; the image only has its source, classes and alt
 * text (since 2.0; images written by 1.x also carry the data-algorithm attributes, which are still read).
 *
 * @param {TinyMCE} editor
 * @param {object} o see imageAttributes, o.svg, the diagram of o.program, and o.exercise, a Parsons or fill-the-gaps
 *     exercise (tiny_algorithm/exercise) or null
 * @returns {Promise<string>}
 */
const imageHtml = async(editor, o) => {
    const m = /width="(\d+)" height="(\d+)"/.exec(o.svg);
    const attrs = imageAttributes(o);
    const src = await imageSource(editor, embedAttributes(o.svg, attrs), o.program.name);
    let blocks = 0;
    o.program.functions.forEach((f) => walk(f.body, () => {
        blocks++;
    }));
    const alt = await getString('imagealt', component, {name: o.program.name || '', functions: o.program.functions.length,
        blocks});
    const classes = [imageClasses(attrs), ...exerciseClasses(o.exercise)].join(' ');
    return `<img src="${escapeAttr(src)}" class="${classes}" alt="${escapeAttr(alt)}" ` +
        `width="${m[1]}" height="${m[2]}">`;
};

// Icons of the maximize button (four corners out, four corners in); the text is in its title and aria-label.
const cornerIcon = (d) => '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">' +
    `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const MAX_ICON = cornerIcon('M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4');
const RESTORE_ICON = cornerIcon('M6 2v4H2M14 6h-4V2M10 14v-4h4M2 10h4v4');

/**
 * A button beside the close button of the dialog that makes it fill the window (and back).
 *
 * @param {Object} modal the Moodle modal
 * @param {Object<string, string>} s strings (ui_fullscreen, ui_exitfullscreen)
 * @param {function(): Array} editors the editors of the dialog, fitted again after the change
 */
const addMaximize = (modal, s, editors) => {
    const dialog = modal.getModal()[0];
    const header = modal.getRoot()[0].querySelector('.modal-header');
    if (!dialog || !header) {
        return;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-link tiny_algorithm-modal-maxbtn';
    const show = (on) => {
        const text = on ? s.ui_exitfullscreen : s.ui_fullscreen;
        button.title = text;
        button.setAttribute('aria-label', text);
        button.setAttribute('aria-pressed', on ? 'true' : 'false');
        button.innerHTML = on ? RESTORE_ICON : MAX_ICON;
    };
    button.addEventListener('click', () => {
        show(dialog.classList.toggle('tiny_algorithm-modal-max'));
        requestAnimationFrame(() => editors().forEach((w) => w && w.zoom && w.zoom.autoFit()));
    });
    show(false);
    const close = header.querySelector('[data-action="hide"]');
    header.insertBefore(button, close);
};

/**
 * The exercise controls of the footer, filled from the image that is edited.
 *
 * @param {HTMLElement} root the dialog
 * @param {function(string): HTMLElement} box the control of an action
 * @param {?HTMLImageElement} existing
 * @returns {{saved: ?Object, kind: HTMLSelectElement, exercise: function(): ?Object, show: function()}} show() hides the
 *     controls the chosen kind does not have
 */
const exerciseControls = (root, box, existing) => {
    const marks = existing ? exerciseOf(existing.classList) : null;
    const saved = marks ? {...marks, ...parseChoices(existing.getAttribute(exerciseAttribute))} : null;
    // What the dialog "Make an exercise" chose; the footer changes only the kind, the number of gaps and Check order.
    let chosen = saved ? {distractors: saved.distractors, fields: saved.fields} : {distractors: [], fields: []};
    const kind = box('exercise');
    kind.value = saved ? saved.kind : '';
    const gapsCount = box('gapscount');
    gapsCount.value = (saved && saved.gaps) || 2;
    const orderCheck = box('ordercheck');
    orderCheck.checked = Boolean(saved && saved.check);
    const exercise = () => (kind.value ? {kind: kind.value, gaps: Number(gapsCount.value) || 1, check: orderCheck.checked,
        ...chosen} : null);
    const set = (made) => {
        kind.value = made.kind;
        gapsCount.value = made.gaps || 2;
        orderCheck.checked = made.check;
        chosen = {distractors: made.distractors, fields: made.fields};
    };
    // Another number of gaps: the fields chosen before are not the exercise any more.
    gapsCount.addEventListener('change', () => {
        chosen.fields = [];
    });
    const show = () => {
        root.querySelector('[data-for="gaps"]').hidden = kind.value !== 'gaps';
        root.querySelector('[data-for="parsons"]').hidden = kind.value !== 'parsons';
        root.querySelector('[data-for="exercise"]').hidden = !kind.value;
    };
    return {saved, kind, exercise, set, show};
};

/**
 * The image of an exercise: the picture of the page shows the exercise, never the solution (each reader gets their own
 * order or gaps).
 *
 * @param {Object} solution
 * @param {Object} exercise
 * @param {Array} tests
 * @param {Object} flags
 * @returns {Object} see imageHtml
 */
const exerciseImage = (solution, exercise, tests, flags) => {
    const preview = buildExercise(solution, exercise, 1);
    const choices = stringifyChoices(exercise.kind === 'parsons' ? {distractors: exercise.distractors}
        : {fields: exercise.fields});
    return {program: preview, svg: renderProgram(preview), solution, tests, flags, exercise, choices};
};

/**
 * The algorithm image the cursor is on, with its attributes read back.
 *
 * @param {TinyMCE} editor
 * @returns {Promise<?HTMLImageElement>} a copy of the image, null when there is none
 */
const selectedAlgorithm = async(editor) => {
    const selected = editor.selection.getNode();
    const data = (img) => /^data:image\/svg\+xml/.test(img.getAttribute('src') || '');
    if (!selected || selected.nodeName !== 'IMG' || !(selected.hasAttribute(dataAttribute) ||
            selected.classList.contains(imageClass) || data(selected))) {
        return null;
    }
    const existing = selected.cloneNode();
    return (await restoreAttributes(existing)) || data(existing) ? existing : null;
};

export const openEditor = async(editor) => {
    await loadStrings();
    const existing = await selectedAlgorithm(editor);
    const shown = existing ? loadModel(existing) : null;
    const savedSolution = existing ? loadSolution(existing) : null;
    const lang = document.documentElement.lang;

    const keys = ['dialogtitle', 'insert', 'cancel', 'interactive', 'showcode', 'showwatch', 'editable', 'allowsolution',
        'tabsolution', 'tabtemplate', 'tabtests', 'separatetemplate', 'copyfromsolution', 'emptytemplate', 'onlyeditable',
        'discard', 'discardquestion', 'discardtitle', 'solutioninpage', 'ui_fullscreen', 'ui_exitfullscreen', 'exercise',
        'exercisenone', 'exerciseparsons', 'exercisegaps', 'exercisegapscount', 'exercisecheck', 'exercisenote'];
    const s = Object.fromEntries((await getStrings(keys.map((key) => ({key, component})))).map((v, i) => [keys[i], v]));
    const check = (action, label, cls = 'mb-0 mr-3') =>
        `<label class="${cls}"><input type="checkbox" data-action="${action}"> ${label}</label>`;
    const exerciseBar = '<div class="tiny_algorithm-footer-exercise w-100 mt-1">' +
        `<label class="mb-0 mr-2">${s.exercise} <select data-action="exercise" class="custom-select custom-select-sm w-auto">` +
        `<option value="">${s.exercisenone}</option><option value="parsons">${s.exerciseparsons}</option>` +
        `<option value="gaps">${s.exercisegaps}</option></select></label>` +
        `<label class="mb-0 mr-2" data-for="gaps">${s.exercisegapscount} <input type="number" data-action="gapscount" ` +
        `class="form-control form-control-sm d-inline-block w-auto" min="1" max="${MAX_GAPS}" value="2"></label>` +
        `<label class="mb-0" data-for="parsons"><input type="checkbox" data-action="ordercheck"> ${s.exercisecheck}</label>` +
        `<div data-for="exercise"><small class="form-text text-muted">${s.exercisenote}</small></div></div>`;
    const tab = (name, label, active = false) => '<li class="nav-item">' +
        `<button type="button" class="nav-link${active ? ' active' : ''}" data-tab="${name}" aria-selected="${active}">` +
        `${label}</button></li>`;

    const modal = await Modal.create({
        title: s.dialogtitle,
        body: `<ul class="nav nav-tabs tiny_algorithm-tabs" role="tablist">${tab('solution', s.tabsolution, true)}` +
            `${tab('template', s.tabtemplate)}${tab('tests', s.tabtests)}</ul>` +
            '<div data-pane="solution" class="tiny_algorithm-root"></div>' +
            `<div data-pane="template" hidden><p class="tiny_algorithm-pane-note">${s.onlyeditable}</p>` +
            `<div class="tiny_algorithm-template-bar">${check('separatetemplate', s.separatetemplate)}` +
            '<button type="button" class="btn btn-secondary btn-sm" data-action="copyfromsolution">' +
            `${s.copyfromsolution}</button> ` +
            `<button type="button" class="btn btn-secondary btn-sm" data-action="emptytemplate">${s.emptytemplate}</button></div>` +
            `<p class="tiny_algorithm-solution-note">${s.solutioninpage}</p>` +
            '<div class="tiny_algorithm-template"></div></div>' +
            `<div data-pane="tests" hidden><p class="tiny_algorithm-pane-note">${s.onlyeditable}</p></div>`,
        footer: '<div class="tiny_algorithm-footer-options mr-auto">' + check('interactive', s.interactive) +
            check('showcode', s.showcode) +
            check('showwatch', s.showwatch) + check('editable', s.editable) + check('allowsolution', s.allowsolution) +
            exerciseBar + '</div>' +
            `<button type="button" class="btn btn-primary" data-action="insert">${s.insert}</button>` +
            `<button type="button" class="btn btn-secondary" data-action="cancel">${s.cancel}</button>`,
        large: true,
        show: true,
        removeOnClose: true,
    });

    const root = modal.getRoot()[0];
    const box = (action) => root.querySelector(`[data-action="${action}"]`);
    const pane = (name) => root.querySelector(`[data-pane="${name}"]`);
    const interactive = box('interactive');
    interactive.checked = Boolean(existing && existing.hasAttribute(runAttribute));
    const showCode = box('showcode');
    showCode.checked = existing ? existing.getAttribute(codeAttribute) !== '0' : true;
    const showWatch = box('showwatch');
    showWatch.checked = existing ? existing.getAttribute(watchAttribute) !== '0' : true;
    const editable = box('editable');
    editable.checked = Boolean(existing && existing.getAttribute(editAttribute) === '1');
    const allowSolution = box('allowsolution');
    allowSolution.checked = Boolean(existing && existing.getAttribute(showSolutionAttribute) === '1');
    const {saved, kind, exercise, set: setExercise, show: showExercise} = exerciseControls(root, box, existing);
    const separate = box('separatetemplate');
    // The starting algorithm of an exercise is made from the solution, not drawn by the teacher.
    separate.checked = Boolean(savedSolution) && !saved;

    const codeConfig = getCodeConfig(editor);
    const widget = new AlgorithmEditor(pane('solution'), {program: savedSolution || shown, lang, chooseLanguage: true,
        codeConfig, onMakeExercise: () => openExerciseDialog(widget.root, widget.getProgram(), exercise(), (made) => {
            setExercise(made);
            box('exercise').dispatchEvent(new Event('change'));
            box('insert').click();
        })});
    let template = null;
    let templateStart = null;
    addMaximize(modal, s, () => [widget, template]);
    const templateHost = root.querySelector('.tiny_algorithm-template');
    const ensureTemplate = () => {
        if (!template) {
            template = new AlgorithmEditor(templateHost, {program: savedSolution ? shown : widget.getProgram(), lang,
                chooseLanguage: true, codeConfig});
            templateStart = JSON.stringify(template.getProgram());
        }
        return template;
    };
    const tests = new TestsPanel(pane('tests'), {
        tests: existing ? deserializeTests(existing.getAttribute(testsAttribute)) : [],
        mode: 'teacher', lang, getSolution: () => widget.getProgram(),
        onCheckQuality: () => openMutationReport(root, widget.getProgram(), tests.getTests().tests, {}, lang),
    });

    const showTab = (name) => {
        root.querySelectorAll('[data-tab]').forEach((b) => {
            b.classList.toggle('active', b.dataset.tab === name);
            b.setAttribute('aria-selected', b.dataset.tab === name ? 'true' : 'false');
        });
        root.querySelectorAll('[data-pane]').forEach((p) => {
            p.hidden = p.dataset.pane !== name;
        });
        if (name === 'template' && separate.checked) {
            ensureTemplate();
        }
    };
    const update = () => {
        const made = Boolean(kind.value);
        if (made) {
            editable.checked = true;
            separate.checked = false;
        }
        editable.disabled = made;
        separate.disabled = made;
        showExercise();
        interactive.disabled = editable.checked;
        if (editable.checked) {
            interactive.checked = true;
        }
        allowSolution.disabled = !editable.checked || !(separate.checked || made);
        root.querySelectorAll('.tiny_algorithm-pane-note').forEach((n) => {
            n.hidden = editable.checked;
        });
        templateHost.hidden = !separate.checked;
        // Students may be able to show the solution only with a separate template, so the warning belongs there.
        root.querySelector('.tiny_algorithm-solution-note').hidden = !editable.checked || !separate.checked;
        box('copyfromsolution').hidden = !separate.checked;
        box('emptytemplate').hidden = !separate.checked;
        if (separate.checked && !pane('template').hidden) {
            ensureTemplate();
        }
    };
    root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
    [editable, separate, kind].forEach((b) => b.addEventListener('change', update));
    box('copyfromsolution').addEventListener('click', () => ensureTemplate().setProgram(widget.getProgram()));
    box('emptytemplate').addEventListener('click', () => ensureTemplate().setProgram(createProgram(widget.getProgram().name)));
    update();

    // Closing the dialog with changes that are not inserted asks first (Cancel, the X, Escape, a click outside).
    const state = () => JSON.stringify([widget.getProgram(), tests.tests,
        [interactive, showCode, showWatch, editable, allowSolution, separate].map((b) => b.checked), exercise()]);
    const start = state();
    const changed = () => state() !== start || Boolean(template && JSON.stringify(template.getProgram()) !== templateStart);
    const close = async() => {
        if (changed()) {
            try {
                await saveCancelPromise(s.discardtitle, s.discardquestion, s.discard);
            } catch (e) {
                return; // Keep editing.
            }
        }
        modal.destroy();
    };
    const guard = (e) => {
        if (changed()) {
            e.preventDefault();
            e.stopPropagation();
            close();
        }
    };
    root.querySelector('[data-action="cancel"]').addEventListener('click', close);
    root.querySelectorAll('[data-action="hide"]').forEach((b) => b.addEventListener('click', guard, true));
    // Escape that the editor did not use (to close its block menu or deselect a block) reaches the dialog.
    modal.getModal()[0].addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            guard(e);
        }
    });
    modal.getRoot().on(ModalEvents.outsideClick, (e) => {
        if (changed()) {
            e.preventDefault();
            close();
        }
    });
    const insert = root.querySelector('[data-action="insert"]');
    insert.addEventListener('click', async() => {
        widget.stop();
        const solution = widget.getProgram();
        const flags = {interactive: interactive.checked, showCode: showCode.checked, showWatch: showWatch.checked,
            editable: editable.checked, showSolution: allowSolution.checked};
        let image;
        if (editable.checked) {
            if (tests.refreshExpected().length) {
                showTab('tests');
                return;
            }
            const made = exercise();
            if (made) {
                image = exerciseImage(solution, made, tests.tests, flags);
            } else {
                const starter = separate.checked ? ensureTemplate() : null;
                if (starter) {
                    starter.stop();
                }
                image = {program: starter ? starter.getProgram() : solution, svg: (starter || widget).getSvg(),
                    solution: starter ? solution : null, tests: tests.tests, flags};
            }
        } else {
            image = {program: solution, svg: widget.getSvg(), flags};
        }
        insert.disabled = true;
        const html = await imageHtml(editor, image);
        editor.undoManager.transact(() => editor.insertContent(html));
        modal.destroy();
    });
};
