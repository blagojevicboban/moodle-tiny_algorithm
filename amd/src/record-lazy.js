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
 * Record a step-by-step execution of an algorithm as a WebM video (flowchart with active block highlighted,
 * console output, and 1D numeric array bars) using the browser's Canvas and MediaRecorder APIs.
 *
 * @module     tiny_algorithm/record-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {RANDOM_SEED, execute} from './interpreter';
import {renderProgram} from './render';
import {MAX_STEPS, parseInputs} from './tests';

/** Default maximum number of recorded steps. */
export const MAX_RECORD_FRAMES = 150;

/**
 * Collect step-by-step frames of an algorithm run (pure, testable without DOM).
 *
 * @param {Object} program algorithm model
 * @param {string} [inputs=''] input values, one per line
 * @param {number} [maxFrames=MAX_RECORD_FRAMES]
 * @returns {Array<{step: number, blockId: ?string, output: string, array: ?{name: string, values: number[]}}>}
 */
export const collectFrames = (program, inputs = '', maxFrames = MAX_RECORD_FRAMES) => {
    const queue = parseInputs(inputs);
    const frames = [];
    let output = '';
    let step = 0;
    const pickArray = (arrays) => {
        if (!Array.isArray(arrays)) {
            return null;
        }
        const a = arrays.find((x) => x.dims === 1 && Array.isArray(x.value) && x.value.length > 0 &&
            x.value.every((v) => typeof v === 'number' && Number.isFinite(v)));
        return a ? {name: a.name, values: a.value.slice(0, 32)} : null;
    };
    try {
        const gen = execute(program, {maxSteps: MAX_STEPS, seed: RANDOM_SEED, track: true});
        let res = gen.next();
        while (!res.done && frames.length < maxFrames) {
            const ev = res.value;
            if (ev.event === 'step') {
                step++;
                frames.push({step, blockId: ev.id || null, output, array: pickArray(ev.arrays)});
            } else if (ev.event === 'output') {
                output += ev.text;
            } else if (ev.event === 'done') {
                frames.push({step, blockId: null, output, array: pickArray(ev.arrays)});
            }
            if (ev.event === 'input') {
                if (!queue.length) {
                    break;
                }
                res = gen.next(queue.shift());
            } else {
                res = gen.next();
            }
        }
    } catch (e) {
        frames.push({step, blockId: null, output, array: null});
    }
    return frames;
};

/**
 * Inject an inline highlight style for one active block id into a rendered flowchart SVG string.
 *
 * @param {string} svg rendered flowchart SVG
 * @param {?string} blockId id of the active block
 * @returns {string}
 */
export const highlightSvg = (svg, blockId) => {
    if (!blockId) {
        return svg;
    }
    const safe = String(blockId).replace(/[^A-Za-z0-9_-]/g, '');
    const css = `<style>g[data-id="${safe}"] > rect, g[data-id="${safe}"] > polygon, ` +
        `g[data-id="${safe}"] > path { stroke: #d9480f; stroke-width: 3.5; fill: #fff3bf; }</style>`;
    return svg.replace(/(<svg\b[^>]*>)/, `$1${css}`);
};

/**
 * Draw an SVG string onto a 2D canvas context inside the given rectangle.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} svg
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @returns {Promise<void>}
 */
const drawSvgOnCanvas = (ctx, svg, x, y, w, h) => new Promise((resolve) => {
    const blob = new Blob([svg], {type: 'image/svg+xml;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
        const scale = Math.min(w / Math.max(1, img.width), h / Math.max(1, img.height), 1.5);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
        URL.revokeObjectURL(url);
        resolve();
    };
    img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve();
    };
    img.src = url;
});

/**
 * Draw the side panel (step counter, array bars and console output) onto the canvas.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} frame
 * @param {number} x
 * @param {number} w
 * @param {number} h
 */
const drawSidePanel = (ctx, frame, x, w, h) => {
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(x, 0, w, h);
    ctx.strokeStyle = '#dee2e6';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();

    ctx.fillStyle = '#212529';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`Step ${frame.step}`, x + 16, 28);

    let y = 50;
    if (frame.array && frame.array.values.length) {
        const vals = frame.array.values;
        const maxVal = Math.max(1, ...vals.map((v) => Math.abs(v)));
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(`${frame.array.name}[${vals.length}]`, x + 16, y);
        y += 12;
        const chartH = 140;
        const barW = Math.max(6, Math.floor((w - 32 - vals.length * 4) / vals.length));
        vals.forEach((v, i) => {
            const bh = Math.max(4, Math.round((Math.abs(v) / maxVal) * (chartH - 20)));
            ctx.fillStyle = v < 0 ? '#d9480f' : '#1f6feb';
            ctx.fillRect(x + 16 + i * (barW + 4), y + chartH - bh, barW, bh);
        });
        y += chartH + 24;
    }

    ctx.fillStyle = '#212529';
    ctx.font = '13px monospace';
    const lines = String(frame.output || '').split('\n').slice(-12);
    lines.forEach((line, idx) => {
        ctx.fillText(line.slice(0, 38), x + 16, y + idx * 18);
    });
};

/**
 * Record the execution of an algorithm to a downloadable WebM video.
 *
 * @param {Object} program algorithm model
 * @param {Object} [opts]
 * @param {string} [opts.inputs='']
 * @param {number} [opts.stepMs=350]
 * @param {number} [opts.maxFrames=MAX_RECORD_FRAMES]
 * @returns {Promise<Blob|null>} WebM blob, or null when MediaRecorder is unsupported
 */
export const recordExecutionWebm = async(program, {inputs = '', stepMs = 350, maxFrames = MAX_RECORD_FRAMES} = {}) => {
    if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
        return null;
    }
    const frames = collectFrames(program, inputs, maxFrames);
    if (!frames.length) {
        return null;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx || typeof canvas.captureStream !== 'function') {
        return null;
    }
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const recorder = new MediaRecorder(canvas.captureStream(15), {mimeType: mime});
    const chunks = [];
    recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
            chunks.push(e.data);
        }
    };
    const done = new Promise((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, {type: 'video/webm'}));
    });
    const baseSvg = renderProgram(program);
    recorder.start();
    for (const frame of frames) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await drawSvgOnCanvas(ctx, highlightSvg(baseSvg, frame.blockId), 12, 12, 616, 516);
        drawSidePanel(ctx, frame, 640, 320, 540);
        await new Promise((resolve) => setTimeout(resolve, stepMs));
    }
    recorder.stop();
    return done;
};
