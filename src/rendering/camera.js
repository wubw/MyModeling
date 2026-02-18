// src/rendering/camera.js
// Orbit camera with mouse controls

import { mat4, vec3 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';
import { getCanvas } from '../core/gl-context.js';

export class OrbitCamera {
    constructor() {
        // Spherical coordinates
        this.radius = 3.0;
        this.theta = Math.PI / 4;  // Horizontal angle
        this.phi = Math.PI / 3;    // Vertical angle (from top)

        this.target = vec3.fromValues(0, 0, 0);
        this.up = vec3.fromValues(0, 1, 0);

        // Matrices
        this.viewMatrix = mat4.create();
        this.projectionMatrix = mat4.create();
        this.viewProjectionMatrix = mat4.create();

        // Limits
        this.minRadius = 1.0;
        this.maxRadius = 10.0;
        this.minPhi = 0.1;
        this.maxPhi = Math.PI - 0.1;

        // Mouse state
        this.isDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;

        // Dirty flag for optimization
        this.dirty = true;

        this.setupControls();
    }

    setupControls() {
        const canvas = getCanvas();

        canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0 && e.shiftKey) {
                // Shift+left click for orbit (left click alone is for sculpting)
                this.isDragging = true;
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
                e.preventDefault();
            } else if (e.button === 1) {
                // Middle click for orbit
                this.isDragging = true;
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
                e.preventDefault();
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            if (!this.isDragging) return;

            const deltaX = e.clientX - this.lastMouseX;
            const deltaY = e.clientY - this.lastMouseY;

            this.theta -= deltaX * 0.01;
            this.phi += deltaY * 0.01;

            // Clamp phi to prevent flipping
            this.phi = Math.max(this.minPhi, Math.min(this.maxPhi, this.phi));

            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
            this.dirty = true;
        });

        canvas.addEventListener('mouseup', () => {
            this.isDragging = false;
        });

        canvas.addEventListener('mouseleave', () => {
            this.isDragging = false;
        });

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            this.radius += e.deltaY * 0.005;
            this.radius = Math.max(this.minRadius, Math.min(this.maxRadius, this.radius));
            this.dirty = true;
        }, { passive: false });

        // Prevent context menu on right-click
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    getPosition(out) {
        // Convert spherical to Cartesian
        const sinPhi = Math.sin(this.phi);
        out[0] = this.target[0] + this.radius * sinPhi * Math.sin(this.theta);
        out[1] = this.target[1] + this.radius * Math.cos(this.phi);
        out[2] = this.target[2] + this.radius * sinPhi * Math.cos(this.theta);
        return out;
    }

    updateMatrices(aspectRatio) {
        const position = vec3.create();
        this.getPosition(position);

        mat4.lookAt(this.viewMatrix, position, this.target, this.up);
        mat4.perspective(this.projectionMatrix, Math.PI / 4, aspectRatio, 0.1, 100.0);
        mat4.multiply(this.viewProjectionMatrix, this.projectionMatrix, this.viewMatrix);

        this.dirty = false;
    }

    /**
     * Get ray from camera through screen point
     * @param {number} screenX - X in pixels
     * @param {number} screenY - Y in pixels
     * @param {number} canvasWidth - Canvas width in pixels
     * @param {number} canvasHeight - Canvas height in pixels
     * @returns {{ origin: vec3, direction: vec3 }}
     */
    screenToRay(screenX, screenY, canvasWidth, canvasHeight) {
        // Convert to normalized device coordinates (-1 to 1)
        const ndcX = (screenX / canvasWidth) * 2 - 1;
        const ndcY = 1 - (screenY / canvasHeight) * 2;

        // Create inverse matrices
        const invProjection = mat4.create();
        const invView = mat4.create();
        mat4.invert(invProjection, this.projectionMatrix);
        mat4.invert(invView, this.viewMatrix);

        // Unproject near and far points
        const nearPoint = vec3.fromValues(ndcX, ndcY, -1);
        const farPoint = vec3.fromValues(ndcX, ndcY, 1);

        // Transform through inverse projection
        const nearWorld = vec3.create();
        const farWorld = vec3.create();

        vec3.transformMat4(nearWorld, nearPoint, invProjection);
        vec3.transformMat4(farWorld, farPoint, invProjection);

        // Perspective divide for projection
        if (nearWorld[2] !== 0) {
            nearWorld[0] /= -nearWorld[2];
            nearWorld[1] /= -nearWorld[2];
            nearWorld[2] = -1;
        }
        if (farWorld[2] !== 0) {
            farWorld[0] /= -farWorld[2];
            farWorld[1] /= -farWorld[2];
            farWorld[2] = 1;
        }

        // Transform to world space
        vec3.transformMat4(nearWorld, nearWorld, invView);
        vec3.transformMat4(farWorld, farWorld, invView);

        // Calculate ray direction
        const direction = vec3.create();
        vec3.subtract(direction, farWorld, nearWorld);
        vec3.normalize(direction, direction);

        const origin = vec3.create();
        this.getPosition(origin);

        return { origin, direction };
    }
}
