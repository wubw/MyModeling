// src/core/texture.js
// Texture loading and management

import { getGL } from './gl-context.js';

export class Texture {
    constructor() {
        const gl = getGL();
        this.texture = gl.createTexture();
        this.loaded = false;
    }

    async loadFromURL(url) {
        const gl = getGL();

        return new Promise((resolve, reject) => {
            const image = new Image();
            image.crossOrigin = 'anonymous';

            image.onload = () => {
                gl.bindTexture(gl.TEXTURE_2D, this.texture);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

                // Set texture parameters
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

                this.loaded = true;
                resolve(this);
            };

            image.onerror = () => {
                reject(new Error(`Failed to load texture: ${url}`));
            };

            image.src = url;
        });
    }

    bind(unit = 0) {
        const gl = getGL();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
    }

    delete() {
        const gl = getGL();
        gl.deleteTexture(this.texture);
    }
}

export async function loadTexture(url) {
    const texture = new Texture();
    try {
        await texture.loadFromURL(url);
    } catch (e) {
        console.warn('Failed to load texture, using generated matcap:', e.message);
        await texture.loadFromURL(generateMatcapDataURL());
    }
    return texture;
}

/**
 * Generate a clay-like matcap texture as a data URL
 */
function generateMatcapDataURL() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 10;

    // Background
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(0, 0, size, size);

    // Create radial gradient for clay sphere look
    const gradient = ctx.createRadialGradient(cx - r / 3, cy - r / 3, 0, cx, cy, r);
    gradient.addColorStop(0, '#f0e6d8');   // Highlight
    gradient.addColorStop(0.5, '#c4a882'); // Mid tone
    gradient.addColorStop(1, '#6b5344');   // Shadow

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    return canvas.toDataURL('image/png');
}
