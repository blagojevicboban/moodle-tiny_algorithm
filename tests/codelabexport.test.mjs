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
 * Tests for exporting Algorithm questions to CodeLab Moodle XML (codelabexport.js).
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {algorithmToCodelabXml, convertAlgorithmBankXml} from '../amd/src/codelabexport.js';
import {createBlock, createProgram, serialize} from '../amd/src/model.js';

const sampleProgram = () => {
    const p = createProgram('Double');
    p.functions[0].body = [
        createBlock('declare', {name: 'x', varType: 'Integer'}),
        createBlock('input', {target: 'x'}),
        createBlock('output', {expr: 'x * 2'}),
    ];
    return p;
};

test('algorithmToCodelabXml generates valid CodeLab Moodle XML with code and tests', () => {
    const xml = algorithmToCodelabXml({
        name: 'Double a number',
        questiontext: '<p>Read an integer and print its double.</p>',
        solution: sampleProgram(),
        tests: [
            {inputs: '5', expected: '10', hidden: false, weight: 1},
            {inputs: '-3', expected: '-6', hidden: true, weight: 2},
        ],
    }, 'cpp');
    assert.match(xml, /<question type="codelab">/);
    assert.match(xml, /<language>cpp<\/language>/);
    assert.match(xml, /cin &gt;&gt; x/);
    assert.match(xml, /"stdin":"5"/);
    assert.match(xml, /"expected":"-6"/);
    assert.match(xml, /"hidden":true/);
});

test('convertAlgorithmBankXml converts exported qtype_algorithm XML bank to qtype_codelab XML', () => {
    const b64 = serialize(sampleProgram());
    const algXml = `<?xml version="1.0" encoding="UTF-8"?>
<quiz>
  <question type="algorithm">
    <name><text>Double</text></name>
    <questiontext format="html"><text><![CDATA[<p>Double x</p>]]></text></questiontext>
    <defaultgrade>2</defaultgrade>
    <penalty>0.2</penalty>
    <solution>${b64}</solution>
    <template></template>
    <tests>[{"inputs":"4","expected":"8","hidden":false,"weight":1}]</tests>
  </question>
</quiz>`;
    const {xml, converted} = convertAlgorithmBankXml(algXml, 'python');
    assert.equal(converted, 1);
    assert.match(xml, /<language>python<\/language>/);
    assert.match(xml, /<defaultgrade>2<\/defaultgrade>/);
    assert.match(xml, /print\(x \* 2\)/);
});
