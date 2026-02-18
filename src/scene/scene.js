// src/scene/scene.js
// Scene manager - handles multiple models

import { vec3, vec4, mat4 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';
import { rayTriangleIntersect } from '../math/geometry.js';

export class Scene {
    constructor() {
        this.models = [];
        this.selectedModel = null;

        // Callbacks
        this.onSelectionChange = null;
        this.onModelsChange = null;
    }

    addModel(model) {
        this.models.push(model);
        if (this.onModelsChange) this.onModelsChange();
        return model;
    }

    removeModel(model) {
        const idx = this.models.indexOf(model);
        if (idx !== -1) {
            this.models.splice(idx, 1);
            if (this.selectedModel === model) {
                this.selectModel(null);
            }
            if (this.onModelsChange) this.onModelsChange();
        }
    }

    removeSelectedModel() {
        if (this.selectedModel) {
            this.removeModel(this.selectedModel);
        }
    }

    selectModel(model) {
        if (this.selectedModel) {
            this.selectedModel.selected = false;
        }
        this.selectedModel = model;
        if (model) {
            model.selected = true;
        }
        if (this.onSelectionChange) this.onSelectionChange(model);
    }

    getModelById(id) {
        return this.models.find(m => m.id === id);
    }

    /**
     * Pick a model from screen coordinates
     * Returns { model, point, triangleIndex, distance } or null
     */
    pick(ray, camera) {
        let closestHit = null;
        let closestDist = Infinity;

        const v0 = vec3.create();
        const v1 = vec3.create();
        const v2 = vec3.create();
        const v0World = vec3.create();
        const v1World = vec3.create();
        const v2World = vec3.create();

        for (const model of this.models) {
            if (model.dirty) {
                model.updateMatrix();
            }

            const mesh = model.mesh;

            // Test all triangles
            for (let t = 0; t < mesh.triangleCount; t++) {
                mesh.getTriangleVertices(t, v0, v1, v2);

                // Transform to world space
                vec3.transformMat4(v0World, v0, model.modelMatrix);
                vec3.transformMat4(v1World, v1, model.modelMatrix);
                vec3.transformMat4(v2World, v2, model.modelMatrix);

                const dist = rayTriangleIntersect(ray.origin, ray.direction, v0World, v1World, v2World);

                if (dist !== null && dist < closestDist) {
                    closestDist = dist;

                    const point = vec3.create();
                    vec3.scaleAndAdd(point, ray.origin, ray.direction, dist);

                    closestHit = {
                        model,
                        point,
                        triangleIndex: t,
                        distance: dist
                    };
                }
            }
        }

        return closestHit;
    }

    /**
     * Pick for sculpting on a specific model
     * Returns hit in local space of the model
     */
    pickForSculpting(ray, model) {
        if (!model) return null;

        if (model.dirty) {
            model.updateMatrix();
        }

        const mesh = model.mesh;
        const v0 = vec3.create();
        const v1 = vec3.create();
        const v2 = vec3.create();
        const v0World = vec3.create();
        const v1World = vec3.create();
        const v2World = vec3.create();

        let closestHit = null;
        let closestDist = Infinity;

        for (let t = 0; t < mesh.triangleCount; t++) {
            mesh.getTriangleVertices(t, v0, v1, v2);

            // Transform to world space
            vec3.transformMat4(v0World, v0, model.modelMatrix);
            vec3.transformMat4(v1World, v1, model.modelMatrix);
            vec3.transformMat4(v2World, v2, model.modelMatrix);

            const dist = rayTriangleIntersect(ray.origin, ray.direction, v0World, v1World, v2World);

            if (dist !== null && dist < closestDist) {
                closestDist = dist;

                const pointWorld = vec3.create();
                vec3.scaleAndAdd(pointWorld, ray.origin, ray.direction, dist);

                // Transform point back to local space for sculpting
                const invModel = mat4.create();
                mat4.invert(invModel, model.modelMatrix);
                const pointLocal = vec3.create();
                vec3.transformMat4(pointLocal, pointWorld, invModel);

                closestHit = {
                    pointWorld,
                    pointLocal,
                    triangleIndex: t,
                    distance: dist
                };
            }
        }

        return closestHit;
    }

    clear() {
        this.models = [];
        this.selectedModel = null;
        if (this.onSelectionChange) this.onSelectionChange(null);
        if (this.onModelsChange) this.onModelsChange();
    }
}
