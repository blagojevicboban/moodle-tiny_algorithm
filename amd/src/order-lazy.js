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
 * Check order of a Parsons exercise: which blocks are in their place. The same rules as
 * qtype_algorithm\local\order (a parity fixture compares the two).
 *
 * @module     tiny_algorithm/order-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
// Keys of a block that hold other blocks.
const CHILDREN = ['then', 'else', 'body', 'default'];
// Keys of a block that do not change what it does.
const IGNORED = ['id', 'note', 'collapsed', 'gaps', ...CHILDREN];

/**
 * What a block does: its kind and fields, without spaces and case.
 *
 * @param {Object} block
 * @returns {string}
 */
export const signature = (block) => {
    const fields = {};
    Object.keys(block).filter((key) => !IGNORED.includes(key)).sort().forEach((key) => {
        fields[key] = key === 'cases' && Array.isArray(block[key]) ? block[key].map((c) => (c && c.value) || '') : block[key];
    });
    return JSON.stringify(fields).toLowerCase().replace(/\s+/g, '');
};

/**
 * The lists of blocks of an algorithm, each known by its place: the function and the blocks around it.
 *
 * @param {Object} program
 * @returns {Map<string, {id: string, sig: string}[]>}
 */
const lists = (program) => {
    const out = new Map();
    const walk = (list, key) => {
        if (!out.has(key)) {
            out.set(key, []);
        }
        list.filter(Boolean).forEach((block) => {
            const sig = signature(block);
            out.get(key).push({id: String(block.id || ''), sig});
            CHILDREN.filter((child) => Array.isArray(block[child]))
                .forEach((child) => walk(block[child], `${key}/${sig}.${child}`));
            (Array.isArray(block.cases) ? block.cases : []).forEach((c, i) => {
                if (c && Array.isArray(c.body)) {
                    walk(c.body, `${key}/${sig}.case${i}`);
                }
            });
        });
    };
    (program.functions || []).forEach((f, i) => {
        if (f && Array.isArray(f.body)) {
            walk(f.body, i === 0 ? 'main' : String(f.name || i).toLowerCase());
        }
    });
    return out;
};

/**
 * The positions in a of a longest common subsequence of a and b.
 *
 * @param {string[]} a
 * @param {string[]} b
 * @returns {Set<number>}
 */
const common = (a, b) => {
    const len = Array.from({length: a.length + 1}, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) {
        for (let j = b.length - 1; j >= 0; j--) {
            len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
        }
    }
    const keep = new Set();
    for (let i = 0, j = 0; i < a.length && j < b.length;) {
        if (a[i] === b[j]) {
            keep.add(i);
            i++;
            j++;
        } else if (len[i + 1][j] >= len[i][j + 1]) {
            i++;
        } else {
            j++;
        }
    }
    return keep;
};

/**
 * Compare an arrangement with the solution.
 *
 * @param {Object} answer the reader's algorithm
 * @param {Object} solution
 * @returns {{wrong: string[], placed: number, total: number}} ids of the blocks not in place, blocks in place, blocks of
 *     the solution
 */
export const checkOrder = (answer, solution) => {
    const want = lists(solution);
    const wrong = [];
    let placed = 0;
    lists(answer).forEach((blocks, key) => {
        const keep = common(blocks.map((b) => b.sig), (want.get(key) || []).map((b) => b.sig));
        blocks.forEach((block, i) => {
            if (keep.has(i)) {
                placed++;
            } else {
                wrong.push(block.id);
            }
        });
    });
    let total = 0;
    want.forEach((blocks) => {
        total += blocks.length;
    });
    return {wrong, placed, total};
};
