// src/scene/model.js
// Model class - wraps a mesh with transform properties

import { mat4, vec3, quat } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';

let nextModelId = 1;

export class Model {
    constructor(mesh, name = 'Model') {
        this.id = nextModelId++;
        this.name = name;
        this.mesh = mesh;

        // Transform properties
        this.position = vec3.fromValues(0, 0, 0);
        this.rotation = quat.create(); // Quaternion rotation
        this.scale = vec3.fromValues(1, 1, 1);

        // Euler angles for UI (in degrees)
        this.eulerAngles = vec3.fromValues(0, 0, 0);

        // Computed matrices
        this.modelMatrix = mat4.create();
        this.normalMatrix = mat4.create();

        // Selection state
        this.selected = false;

        // Dirty flag
        this.dirty = true;

        this.updateMatrix();
    }

    setPosition(x, y, z) {
        vec3.set(this.position, x, y, z);
        this.dirty = true;
    }

    setRotation(x, y, z) {
        // Set rotation from euler angles (in degrees)
        vec3.set(this.eulerAngles, x, y, z);
        quat.fromEuler(this.rotation, x, y, z);
        this.dirty = true;
    }

    setScale(x, y, z) {
        if (y === undefined) {
            // Uniform scale
            vec3.set(this.scale, x, x, x);
        } else {
            vec3.set(this.scale, x, y, z);
        }
        this.dirty = true;
    }

    translate(dx, dy, dz) {
        this.position[0] += dx;
        this.position[1] += dy;
        this.position[2] += dz;
        this.dirty = true;
    }

    rotateY(degrees) {
        this.eulerAngles[1] += degrees;
        quat.fromEuler(this.rotation, this.eulerAngles[0], this.eulerAngles[1], this.eulerAngles[2]);
        this.dirty = true;
    }

    updateMatrix() {
        // Build model matrix: T * R * S
        mat4.identity(this.modelMatrix);
        mat4.translate(this.modelMatrix, this.modelMatrix, this.position);

        const rotMat = mat4.create();
        mat4.fromQuat(rotMat, this.rotation);
        mat4.multiply(this.modelMatrix, this.modelMatrix, rotMat);

        mat4.scale(this.modelMatrix, this.modelMatrix, this.scale);

        // Normal matrix for lighting
        mat4.invert(this.normalMatrix, this.modelMatrix);
        mat4.transpose(this.normalMatrix, this.normalMatrix);

        this.dirty = false;
    }

    /**
     * Get axis-aligned bounding box in world space
     */
    getBoundingBox() {
        const min = vec3.fromValues(Infinity, Infinity, Infinity);
        const max = vec3.fromValues(-Infinity, -Infinity, -Infinity);
        const v = vec3.create();

        for (let i = 0; i < this.mesh.vertexCount; i++) {
            this.mesh.getVertex(i, v);
            vec3.transformMat4(v, v, this.modelMatrix);

            vec3.min(min, min, v);
            vec3.max(max, max, v);
        }

        return { min, max };
    }

    /**
     * Get center of bounding box in world space
     */
    getCenter() {
        const bbox = this.getBoundingBox();
        const center = vec3.create();
        vec3.add(center, bbox.min, bbox.max);
        vec3.scale(center, center, 0.5);
        return center;
    }

    clone() {
        const clonedMesh = this.mesh.clone();
        const model = new Model(clonedMesh, this.name + ' Copy');
        vec3.copy(model.position, this.position);
        quat.copy(model.rotation, this.rotation);
        vec3.copy(model.scale, this.scale);
        vec3.copy(model.eulerAngles, this.eulerAngles);
        model.dirty = true;
        return model;
    }
}
