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
 * Zoom for the diagram SVG inside a scrollable element (used by the editor and the reader view).
 * The SVG keeps its viewBox, only its width / height attributes are scaled, so scrollbars follow the zoom.
 *
 * @module tiny_algorithm/zoom-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
const MIN = 0.2;
const MAX = 4;
const FACTOR = 1.25;

export class Zoom {
    /**
     * @param {HTMLElement} scrollEl scrollable element that contains the <svg>
     */
    constructor(scrollEl) {
        this.el = scrollEl;
        this.scale = 1;
        this.label = null;
        // Ctrl + mouse wheel zooms around the pointer.
        scrollEl.addEventListener('wheel', (e) => {
            if (!(e.ctrlKey || e.metaKey)) {
                return;
            }
            e.preventDefault();
            this.zoomBy(e.deltaY < 0 ? FACTOR : 1 / FACTOR, e.clientX, e.clientY);
        }, {passive: false});
        // Two fingers zoom (pinch) around their middle; one finger still scrolls.
        this.pinching = false;
        let pinch = null;
        const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
        scrollEl.style.touchAction = 'pan-x pan-y';
        scrollEl.addEventListener('touchstart', (e) => {
            pinch = e.touches.length === 2 ? {d: dist(e.touches), scale: this.scale} : null;
            this.pinching = Boolean(pinch);
        }, {passive: true});
        scrollEl.addEventListener('touchmove', (e) => {
            if (!pinch || e.touches.length !== 2) {
                return;
            }
            e.preventDefault();
            if (pinch.d > 0) {
                this.set(pinch.scale * dist(e.touches) / pinch.d, (e.touches[0].clientX + e.touches[1].clientX) / 2,
                    (e.touches[0].clientY + e.touches[1].clientY) / 2);
            }
        }, {passive: false});
        scrollEl.addEventListener('touchend', (e) => {
            if (e.touches.length < 2) {
                pinch = null;
                this.pinching = false;
            }
        });
    }

    svg() {
        return this.el.querySelector('svg');
    }

    /**
     * Unscaled size of the svg, remembered on first use (the editor replaces the svg on every refresh).
     *
     * @param {SVGElement} svg diagram svg
     */
    base(svg) {
        if (!svg.dataset.bw) {
            svg.dataset.bw = svg.getAttribute('width');
            svg.dataset.bh = svg.getAttribute('height');
        }
        return [Number(svg.dataset.bw), Number(svg.dataset.bh)];
    }

    /** Apply the current scale to the (possibly new) svg. */
    apply() {
        const svg = this.svg();
        if (svg) {
            const [w, h] = this.base(svg);
            svg.setAttribute('width', Math.round(w * this.scale));
            svg.setAttribute('height', Math.round(h * this.scale));
        }
        if (this.label) {
            this.label.textContent = `${Math.round(this.scale * 100)}%`;
        }
    }

    set(scale, clientX = null, clientY = null) {
        const old = this.scale;
        this.scale = Math.min(MAX, Math.max(MIN, scale));
        if (old === this.scale) {
            return;
        }
        const rect = this.el.getBoundingClientRect();
        const ax = (clientX === null ? rect.left + rect.width / 2 : clientX) - rect.left;
        const ay = (clientY === null ? rect.top + rect.height / 2 : clientY) - rect.top;
        const px = (this.el.scrollLeft + ax) / old;
        const py = (this.el.scrollTop + ay) / old;
        this.apply();
        this.el.scrollLeft = px * this.scale - ax;
        this.el.scrollTop = py * this.scale - ay;
    }

    zoomBy(factor, clientX = null, clientY = null) {
        this.set(this.scale * factor, clientX, clientY);
    }

    reset() {
        this.set(1);
    }

    /** Scale down so that the diagram fits the width (never enlarges). */
    fit() {
        const svg = this.svg();
        if (svg && this.el.clientWidth > 0) {
            const [w] = this.base(svg);
            this.set(Math.min(1, (this.el.clientWidth - 16) / w));
        }
    }

    /** Fit only when the diagram is wider than the available space. */
    autoFit() {
        const svg = this.svg();
        if (svg && this.el.clientWidth > 0 && this.base(svg)[0] > this.el.clientWidth) {
            this.fit();
        }
    }

    /**
     * Build the zoom buttons.
     *
     * @param {Function} t string lookup (key) => text
     * @returns {HTMLElement}
     */
    controls(t) {
        const mk = (text, title, fn) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn btn-secondary btn-sm tiny_algorithm-zoom-btn';
            b.textContent = text;
            b.title = title;
            b.setAttribute('aria-label', title);
            b.addEventListener('click', fn);
            return b;
        };
        this.label = mk(`${Math.round(this.scale * 100)}%`, t('zoomreset'), () => this.reset());
        // Its name is what it shows (the zoom); the title says what it does.
        this.label.removeAttribute('aria-label');
        const box = document.createElement('span');
        box.className = 'tiny_algorithm-zoom';
        box.append(
            mk('−', t('zoomout'), () => this.zoomBy(1 / FACTOR)),
            this.label,
            mk('+', t('zoomin'), () => this.zoomBy(FACTOR)),
            mk(t('fit'), t('fit'), () => this.fit())
        );
        return box;
    }
}
