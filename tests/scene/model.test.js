// tests/scene/model.test.js
// Tests for Model class

import { describe, it, expect, beforeEach } from 'vitest';
import { vec3, quat } from 'gl-matrix';
import { Model } from '../../src/scene/model.js';
import { createCube } from '../../src/sculpting/primitives.js';
import { expectVec3Close } from '../helpers.js';

describe('Model', () => {
    let model;

    beforeEach(() => {
        const mesh = createCube(1);
        model = new Model(mesh, 'TestCube');
    });

    describe('constructor', () => {
        it('assigns unique id', () => {
            const mesh = createCube(1);
            const model1 = new Model(mesh, 'Model1');
            const model2 = new Model(mesh, 'Model2');

            expect(model1.id).not.toBe(model2.id);
        });

        it('sets name', () => {
            expect(model.name).toBe('TestCube');
        });

        it('initializes position at origin', () => {
            expectVec3Close(model.position, [0, 0, 0]);
        });

        it('initializes scale to 1', () => {
            expectVec3Close(model.scale, [1, 1, 1]);
        });

        it('initializes rotation to identity', () => {
            const identity = quat.create();
            expect(model.rotation[0]).toBeCloseTo(identity[0], 5);
            expect(model.rotation[1]).toBeCloseTo(identity[1], 5);
            expect(model.rotation[2]).toBeCloseTo(identity[2], 5);
            expect(model.rotation[3]).toBeCloseTo(identity[3], 5);
        });

        it('is not selected by default', () => {
            expect(model.selected).toBe(false);
        });
    });

    describe('setPosition', () => {
        it('updates position', () => {
            model.setPosition(1, 2, 3);
            expectVec3Close(model.position, [1, 2, 3]);
        });

        it('marks model as dirty', () => {
            model.dirty = false;
            model.setPosition(1, 0, 0);
            expect(model.dirty).toBe(true);
        });
    });

    describe('setRotation', () => {
        it('updates euler angles', () => {
            model.setRotation(45, 90, 0);
            expect(model.eulerAngles[0]).toBeCloseTo(45, 3);
            expect(model.eulerAngles[1]).toBeCloseTo(90, 3);
            expect(model.eulerAngles[2]).toBeCloseTo(0, 3);
        });

        it('marks model as dirty', () => {
            model.dirty = false;
            model.setRotation(0, 45, 0);
            expect(model.dirty).toBe(true);
        });
    });

    describe('setScale', () => {
        it('sets uniform scale with single value', () => {
            model.setScale(2);
            expectVec3Close(model.scale, [2, 2, 2]);
        });

        it('sets non-uniform scale with three values', () => {
            model.setScale(1, 2, 3);
            expectVec3Close(model.scale, [1, 2, 3]);
        });

        it('marks model as dirty', () => {
            model.dirty = false;
            model.setScale(2);
            expect(model.dirty).toBe(true);
        });
    });

    describe('translate', () => {
        it('adds to current position', () => {
            model.setPosition(1, 1, 1);
            model.translate(1, 2, 3);
            expectVec3Close(model.position, [2, 3, 4]);
        });

        it('marks model as dirty', () => {
            model.dirty = false;
            model.translate(1, 0, 0);
            expect(model.dirty).toBe(true);
        });
    });

    describe('rotateY', () => {
        it('accumulates rotation', () => {
            model.rotateY(45);
            model.rotateY(45);
            expect(model.eulerAngles[1]).toBeCloseTo(90, 3);
        });
    });

    describe('updateMatrix', () => {
        it('clears dirty flag', () => {
            model.dirty = true;
            model.updateMatrix();
            expect(model.dirty).toBe(false);
        });

        it('translation affects model matrix', () => {
            model.setPosition(5, 0, 0);
            model.updateMatrix();

            // Transform origin through model matrix
            const origin = vec3.fromValues(0, 0, 0);
            const transformed = vec3.create();
            vec3.transformMat4(transformed, origin, model.modelMatrix);

            expectVec3Close(transformed, [5, 0, 0]);
        });

        it('scale affects model matrix', () => {
            model.setScale(2);
            model.updateMatrix();

            // Transform unit point through model matrix
            const point = vec3.fromValues(1, 0, 0);
            const transformed = vec3.create();
            vec3.transformMat4(transformed, point, model.modelMatrix);

            expectVec3Close(transformed, [2, 0, 0]);
        });
    });

    describe('getBoundingBox', () => {
        it('returns min/max in world space', () => {
            model.updateMatrix();
            const bbox = model.getBoundingBox();

            expect(bbox.min).toBeDefined();
            expect(bbox.max).toBeDefined();
            expect(bbox.min[0]).toBeLessThan(bbox.max[0]);
            expect(bbox.min[1]).toBeLessThan(bbox.max[1]);
            expect(bbox.min[2]).toBeLessThan(bbox.max[2]);
        });

        it('respects translation', () => {
            model.setPosition(10, 0, 0);
            model.updateMatrix();
            const bbox = model.getBoundingBox();

            expect(bbox.min[0]).toBeGreaterThan(9);
            expect(bbox.max[0]).toBeGreaterThan(10);
        });

        it('respects scale', () => {
            model.setScale(2);
            model.updateMatrix();
            const bbox = model.getBoundingBox();

            // Original cube is size 1, so half extent was 0.5
            // With scale 2, half extent is 1.0
            expect(bbox.max[0]).toBeCloseTo(1.0, 1);
            expect(bbox.min[0]).toBeCloseTo(-1.0, 1);
        });
    });

    describe('getCenter', () => {
        it('returns center of bounding box', () => {
            model.updateMatrix();
            const center = model.getCenter();

            // Unscaled, centered cube should have center at origin
            expectVec3Close(center, [0, 0, 0], 2);
        });

        it('follows model position', () => {
            model.setPosition(5, 3, 1);
            model.updateMatrix();
            const center = model.getCenter();

            expectVec3Close(center, [5, 3, 1], 2);
        });
    });

    describe('clone', () => {
        it('creates model with same transform', () => {
            model.setPosition(1, 2, 3);
            model.setRotation(0, 45, 0);
            model.setScale(2);

            const cloned = model.clone();

            expectVec3Close(cloned.position, model.position);
            expectVec3Close(cloned.scale, model.scale);
            expectVec3Close(cloned.eulerAngles, model.eulerAngles);
        });

        it('creates independent mesh', () => {
            const cloned = model.clone();

            // Modify original mesh
            model.mesh.displaceVertex(0, vec3.fromValues(100, 0, 0));

            // Clone should be unaffected
            const v = vec3.create();
            cloned.mesh.getVertex(0, v);
            expect(v[0]).toBeLessThan(10);
        });

        it('has different id', () => {
            const cloned = model.clone();
            expect(cloned.id).not.toBe(model.id);
        });

        it('has modified name', () => {
            const cloned = model.clone();
            expect(cloned.name).toContain('Copy');
        });
    });
});
