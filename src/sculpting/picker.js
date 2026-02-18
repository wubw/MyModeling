// src/sculpting/picker.js
// Mouse-to-3D raycasting for sculpting

import { vec3 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';
import { rayTriangleIntersect } from '../math/geometry.js';

export class Picker {
    constructor(mesh, camera) {
        this.mesh = mesh;
        this.camera = camera;

        // Reusable vectors
        this.v0 = vec3.create();
        this.v1 = vec3.create();
        this.v2 = vec3.create();
    }

    /**
     * Cast ray from screen coordinates and find mesh intersection
     * @returns {{ point: vec3, triangleIndex: number, distance: number } | null}
     */
    pick(screenX, screenY, canvasWidth, canvasHeight) {
        const ray = this.camera.screenToRay(screenX, screenY, canvasWidth, canvasHeight);

        let closestHit = null;
        let closestDist = Infinity;

        // Test all triangles (brute force - fine for ~5k verts)
        for (let t = 0; t < this.mesh.triangleCount; t++) {
            this.mesh.getTriangleVertices(t, this.v0, this.v1, this.v2);

            const dist = rayTriangleIntersect(ray.origin, ray.direction, this.v0, this.v1, this.v2);

            if (dist !== null && dist < closestDist) {
                closestDist = dist;

                const point = vec3.create();
                vec3.scaleAndAdd(point, ray.origin, ray.direction, dist);

                closestHit = {
                    point,
                    triangleIndex: t,
                    distance: dist
                };
            }
        }

        return closestHit;
    }
}
