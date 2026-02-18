// src/rendering/camera.js
// Orbit camera with mouse controls

import { mat4, vec3, vec4 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';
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
        this.invViewProjectionMatrix = mat4.create();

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
    }

    setupControls() {
        const canvas = getCanvas();

        canvas.addEventListener('mousedown', (e) => {
            // Right click OR shift+left click OR middle click for orbit
            if (e.button === 2 || (e.button === 0 && e.shiftKey) || e.button === 1) {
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

        // Compute inverse view-projection for raycasting
        const viewProj = mat4.create();
        mat4.multiply(viewProj, this.projectionMatrix, this.viewMatrix);
        mat4.invert(this.invViewProjectionMatrix, viewProj);

        this.dirty = false;
    }

    /**
     * Get ray from camera through screen point
     */
    screenToRay(screenX, screenY, canvasWidth, canvasHeight) {
        // Convert to normalized device coordinates (-1 to 1)
        const ndcX = (screenX / canvasWidth) * 2 - 1;
        const ndcY = 1 - (screenY / canvasHeight) * 2;

        // Unproject near point (z = -1 in NDC)
        const nearClip = vec4.fromValues(ndcX, ndcY, -1, 1);
        const farClip = vec4.fromValues(ndcX, ndcY, 1, 1);

        // Transform to world space
        const nearWorld = vec4.create();
        const farWorld = vec4.create();

        vec4.transformMat4(nearWorld, nearClip, this.invViewProjectionMatrix);
        vec4.transformMat4(farWorld, farClip, this.invViewProjectionMatrix);

        // Perspective divide
        if (nearWorld[3] !== 0) {
            nearWorld[0] /= nearWorld[3];
            nearWorld[1] /= nearWorld[3];
            nearWorld[2] /= nearWorld[3];
        }
        if (farWorld[3] !== 0) {
            farWorld[0] /= farWorld[3];
            farWorld[1] /= farWorld[3];
            farWorld[2] /= farWorld[3];
        }

        // Calculate ray
        const origin = vec3.fromValues(nearWorld[0], nearWorld[1], nearWorld[2]);
        const far = vec3.fromValues(farWorld[0], farWorld[1], farWorld[2]);

        const direction = vec3.create();
        vec3.subtract(direction, far, origin);
        vec3.normalize(direction, direction);

        return { origin, direction };
    }
}
