// src/core/gl-context.js
// WebGL2 context initialization and canvas management

let gl = null;
let canvas = null;

export function initGL(canvasId) {
    canvas = document.getElementById(canvasId);
    if (!canvas) {
        throw new Error(`Canvas element '${canvasId}' not found`);
    }

    gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: true,
        depth: true,
        preserveDrawingBuffer: false
    });

    if (!gl) {
        throw new Error('WebGL2 not supported in this browser');
    }

    // Set up viewport to match canvas size
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Enable depth testing for 3D
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    // Set clear color to neutral gray
    gl.clearColor(0.18, 0.18, 0.18, 1.0);

    return gl;
}

export function resizeCanvas() {
    const displayWidth = canvas.clientWidth;
    const displayHeight = canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;

    const width = Math.floor(displayWidth * dpr);
    const height = Math.floor(displayHeight * dpr);

    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        if (gl) {
            gl.viewport(0, 0, width, height);
        }
    }
}

export function getGL() {
    if (!gl) {
        throw new Error('GL context not initialized. Call initGL() first.');
    }
    return gl;
}

export function getCanvas() {
    return canvas;
}

export function clear() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
}
