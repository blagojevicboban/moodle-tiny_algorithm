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
 * The dialog "Make an exercise": Parsons with wrong blocks or fill-the-gaps with chosen fields, made from the algorithm of
 * the editor, with a preview of what a student may get.
 *
 * @module     tiny_algorithm/exercisedialog-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {el, openDialog} from './dialog';
import {makeDistractors} from './distractors-lazy';
import {MAX_DISTRACTORS, MAX_GAPS, buildExercise, gapCandidates} from './exercise-lazy';
import {labelOf} from './layout-lazy';
import {findBlock, serialize} from './model';
import {renderProgram} from './render';
import {t} from './strings';

/**
 * What the teacher chose, as the exercise of an image.
 *
 * @param {Object} state see openExerciseDialog
 * @returns {{kind: string, gaps: number, check: boolean, distractors: Object[], fields: Array<[string, string]>}}
 */
const chosen = (state) => {
    const parsons = state.kind === 'parsons';
    const fields = parsons ? [] : state.fields;
    return {
        kind: state.kind,
        gaps: parsons ? 0 : Math.min(MAX_GAPS, fields.length || state.gaps),
        check: parsons && state.check,
        distractors: parsons ? state.made.filter((d) => state.used.has(d.block.id)) : [],
        fields,
    };
};

const picture = (program) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderProgram(program))}`;

/**
 * A check box with its text.
 *
 * @param {string} text
 * @param {boolean} on
 * @param {function(boolean)} change
 * @returns {HTMLElement}
 */
const tick = (text, on, change) => {
    const box = el('input', {type: 'checkbox', checked: on, onchange: () => change(box.checked)});
    return el('label', {'class': 'tiny_algorithm-exercise-item'}, box, ' ', text);
};

/**
 * A list of numbers to choose from.
 *
 * @param {string} text label
 * @param {number} from
 * @param {number} to
 * @param {number} value
 * @param {function(number)} change
 * @returns {HTMLElement}
 */
const numberSelect = (text, from, to, value, change) => {
    const select = el('select', {'class': 'custom-select custom-select-sm w-auto', onchange: () => change(Number(select.value))},
        Array.from({length: to - from + 1}, (x, i) => el('option', {value: from + i}, String(from + i))));
    select.value = String(value);
    return el('label', {'class': 'tiny_algorithm-exercise-item'}, `${text} `, select);
};

/**
 * Open the dialog.
 *
 * @param {HTMLElement} host widget root of the editor
 * @param {Object} program the solution
 * @param {?Object} current the exercise the image already has
 * @param {function(Object)} insert puts the chosen exercise into the page
 */
export const openExerciseDialog = (host, program, current, insert) => {
    const candidates = gapCandidates(program);
    const known = (current && current.fields) || [];
    const kept = (current && current.distractors) || [];
    const state = {
        kind: (current && current.kind) || 'parsons',
        check: current ? Boolean(current.check) : true,
        gaps: (current && current.gaps) || 2,
        fields: known.filter(([id, field]) => candidates.some((c) => c.id === id && c.field === field)),
        made: kept,
        used: new Set(kept.map((d) => d.block.id)),
        wrong: kept.length,
        seed: 1,
        student: 1,
    };
    const options = el('div', {});
    const image = el('img', {'class': 'tiny_algorithm-exercise-preview', alt: t('expreview')});
    const preview = () => {
        image.src = picture(buildExercise(program, chosen(state), state.student));
    };
    const make = () => {
        state.made = makeDistractors(program, state.wrong, state.seed);
        state.used = new Set(state.made.map((d) => d.block.id));
    };
    // The label of an Input or Output block already says its kind.
    const blockText = (block) => {
        const label = labelOf(block);
        const type = t(`b.${block.type}`);
        return label.startsWith(type) ? label : `${type}: ${label}`;
    };
    const parsonsOptions = () => [
        numberSelect(t('exwrong'), 0, MAX_DISTRACTORS, state.wrong, (n) => {
            state.wrong = n;
            make();
            render();
        }),
        state.made.length ? el('button', {type: 'button', 'class': 'btn btn-secondary btn-sm', onclick: () => {
            state.seed++;
            make();
            render();
        }}, t('exother')) : null,
        el('div', {}, state.made.map((d) => tick(blockText(d.block), state.used.has(d.block.id), (on) => {
            state.used[on ? 'add' : 'delete'](d.block.id);
            preview();
        }))),
        tick(t('excheck'), state.check, (on) => {
            state.check = on;
        }),
    ];
    const gapsOptions = () => [
        numberSelect(t('exgapcount'), 1, MAX_GAPS, state.gaps, (n) => {
            state.gaps = n;
            preview();
        }),
        el('div', {'class': 'text-muted small'}, t('exfields')),
        el('div', {}, candidates.map(({id, field}) => tick(blockText(findBlock(program, id).block) +
                (field === 'start' || field === 'end' ? ` (${t(`ex${field}`)})` : ''),
            state.fields.some((f) => f[0] === id && f[1] === field), (on) => {
                state.fields = state.fields.filter((f) => f[0] !== id || f[1] !== field);
                if (on && state.fields.length < MAX_GAPS) {
                    state.fields.push([id, field]);
                }
                render();
            }))),
    ];
    const render = () => {
        options.replaceChildren(...(state.kind === 'parsons' ? parsonsOptions() : gapsOptions()).filter(Boolean));
        preview();
    };
    const kind = el('select', {'class': 'custom-select custom-select-sm w-auto', onchange: () => {
        state.kind = kind.value;
        render();
    }}, el('option', {value: 'parsons'}, t('exparsons')), el('option', {value: 'gaps'}, t('exgaps')));
    kind.value = state.kind;
    const another = el('button', {type: 'button', 'class': 'btn btn-link btn-sm', onclick: () => {
        state.student++;
        preview();
    }}, t('exshuffle'));
    const status = el('span', {role: 'status', 'class': 'small'});
    let dialog = null;
    const actions = [
        el('button', {type: 'button', 'class': 'btn btn-primary btn-sm', onclick: () => {
            dialog.close();
            insert(chosen(state));
        }}, t('exinsert')),
        el('button', {type: 'button', 'class': 'btn btn-secondary btn-sm', onclick: () => {
            const made = chosen(state);
            const text = JSON.stringify({algorithmExercise: 1, kind: made.kind, solution: serialize(program),
                distractors: made.distractors.length, gaps: made.gaps, ordercheck: made.check,
                distractorBlocks: made.distractors, gapFields: made.fields});
            // Without the clipboard (no https) the text is shown, selected, to be copied by hand.
            const byHand = () => {
                const area = el('textarea', {'class': 'form-control', rows: 3, readonly: true, 'aria-label': t('excopy')});
                area.value = text;
                status.replaceChildren(area);
                area.select();
            };
            if (!navigator.clipboard) {
                byHand();
                return;
            }
            navigator.clipboard.writeText(text).then(() => {
                status.textContent = t('excopied');
                return status;
            }).catch(byHand);
        }}, t('excopy')),
    ];
    const body = el('div', {'class': 'tiny_algorithm-exercise'},
        el('label', {}, `${t('exkind')} `, kind), options, status,
        el('div', {}, el('strong', {}, t('expreview')), another), image);
    render();
    dialog = openDialog(host, t('makeexercise').replace('…', ''), body, actions);
};
