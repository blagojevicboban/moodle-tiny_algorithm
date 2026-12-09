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
 * Export an Algorithm question (or a whole Moodle XML bank of Algorithm questions) to native CodeLab Moodle XML
 * (qtype_codelab): generates the solution and optional starter template in the chosen programming language and
 * transfers all test cases (stdin, expected output, hidden flag, weights).
 *
 * @module tiny_algorithm/codelabexport
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {generate} from './codegen';
import {deserialize} from './model';

/** Mapping from tiny_algorithm codegen language keys to qtype_codelab language codes. */
export const CODELAB_LANGS = {
    python: 'python',
    c: 'c',
    cpp: 'cpp',
    java: 'java',
    csharp: 'csharp',
    js: 'javascript',
    php: 'php',
    pascal: 'pascal',
    go: 'go',
    rust: 'rust',
};

const escXml = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const cdata = (s) => `<![CDATA[${String(s ?? '').replace(/\]\]>/g, ']]]]><![CDATA[>')}]]>`;

const tag = (name, value) => `    <${name}>${escXml(value)}</${name}>`;

const unix = (s) => String(s ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

/**
 * Convert Algorithm test objects to CodeLab test objects.
 *
 * @param {Array} tests algorithm test cases
 * @returns {Array}
 */
export const convertTests = (tests) => (Array.isArray(tests) ? tests : [])
    .filter((tc) => tc && typeof tc === 'object' && !tc.fn)
    .map((tc) => ({
        stdin: unix(tc.inputs ?? ''),
        expected: unix(tc.expected ?? ''),
        code: '',
        hidden: Boolean(tc.hidden),
        weight: Number.isFinite(Number(tc.weight)) && Number(tc.weight) >= 0 ? Number(tc.weight) : 1,
    }));

/**
 * Build one <question type="codelab"> XML fragment from an Algorithm question definition.
 *
 * @param {Object} q
 * @param {string} q.name question title
 * @param {string} [q.questiontext] HTML task description
 * @param {Object|string|null} q.solution program model or base64-serialized model
 * @param {Object|string|null} [q.template] optional starter template model or base64
 * @param {Array} [q.tests] algorithm tests
 * @param {string} [q.lang='python'] target tiny_algorithm language key
 * @param {number} [q.defaultgrade=1]
 * @param {number} [q.penalty=0.1]
 * @param {number} [q.tolerance=0.001]
 * @returns {string}
 */
export const buildCodelabQuestionXml = (q) => {
    const langKey = Object.hasOwn(CODELAB_LANGS, q.lang) ? q.lang : 'python';
    const codelabLang = CODELAB_LANGS[langKey];
    const solModel = typeof q.solution === 'string' && q.solution.trim() ? deserialize(q.solution.trim()) : q.solution;
    const tplModel = typeof q.template === 'string' && q.template.trim() ? deserialize(q.template.trim()) : q.template;
    const solutionCode = solModel ? unix(generate(langKey, solModel)) : '';
    const templateCode = tplModel ? unix(generate(langKey, tplModel)) : '';
    const tests = convertTests(q.tests);
    const fields = [
        ['language', codelabLang],
        ['template', templateCode],
        ['solution', solutionCode],
        ['prefix', ''],
        ['suffix', ''],
        ['tests', JSON.stringify(tests)],
        ['showtests', '1'],
        ['comparison', 'spaces'],
        ['tolerance', String(q.tolerance ?? 0.001)],
        ['cputime', '0'],
        ['memorylimit', '0'],
        ['noassist', '0'],
        ['nopaste', '0'],
        ['parsons', '0'],
        ['distractors', ''],
        ['aihints', '0'],
        ['timelimit', '0'],
        ['ordercheck', '0'],
        ['files', '[]'],
        ['gaps', '0'],
        ['compiler', ''],
        ['std', ''],
        ['rules', ''],
    ];
    return [
        '  <question type="codelab">',
        `    <name><text>${escXml(q.name || 'Algorithm')}</text></name>`,
        `    <questiontext format="html"><text>${cdata(q.questiontext || '')}</text></questiontext>`,
        '    <generalfeedback format="html"><text></text></generalfeedback>',
        tag('defaultgrade', q.defaultgrade ?? 1),
        tag('penalty', q.penalty ?? 0.1),
        tag('hidden', 0),
        ...fields.map(([k, v]) => tag(k, v)),
        '  </question>',
    ].join('\n');
};

/**
 * Wrap one or more <question> fragments into a full Moodle XML <quiz> document.
 *
 * @param {Object|Object[]} questions single question or array of questions
 * @param {string} [lang='python'] target language key
 * @returns {string}
 */
export const algorithmToCodelabXml = (questions, lang = 'python') => {
    const list = Array.isArray(questions) ? questions : [questions];
    const body = list.map((q) => buildCodelabQuestionXml({...q, lang: q.lang || lang})).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<quiz>\n${body}\n</quiz>\n`;
};

const unescXml = (s) => String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, '\'')
    .replace(/&amp;/g, '&');

const extractTag = (block, name) => {
    const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`));
    return m ? m[1] : '';
};

const extractTextTag = (block, name) => {
    const inner = extractTag(block, name);
    const tm = inner.match(/<text>([\s\S]*?)<\/text>/);
    return unescXml(tm ? tm[1] : inner).trim();
};

/**
 * Convert an exported Moodle XML file containing <question type="algorithm"> items into a CodeLab Moodle XML file.
 *
 * @param {string} xmlText raw Moodle XML
 * @param {string} [lang='python'] target language key
 * @returns {{xml: string, converted: number}}
 */
export const convertAlgorithmBankXml = (xmlText, lang = 'python') => {
    const re = /<question\s+type="algorithm"[^>]*>([\s\S]*?)<\/question>/g;
    const items = [];
    let m = re.exec(String(xmlText || ''));
    while (m) {
        const block = m[1];
        const testsRaw = unescXml(extractTag(block, 'tests')).trim();
        let tests = [];
        try {
            tests = testsRaw ? JSON.parse(testsRaw) : [];
        } catch (e) {
            tests = [];
        }
        items.push({
            name: extractTextTag(block, 'name'),
            questiontext: extractTextTag(block, 'questiontext'),
            solution: unescXml(extractTag(block, 'solution')).trim(),
            template: unescXml(extractTag(block, 'template')).trim(),
            tests,
            defaultgrade: Number(unescXml(extractTag(block, 'defaultgrade')).trim()) || 1,
            penalty: Number(unescXml(extractTag(block, 'penalty')).trim()) || 0.1,
            lang,
        });
        m = re.exec(String(xmlText || ''));
    }
    return {xml: algorithmToCodelabXml(items, lang), converted: items.length};
};
