// tests/scene/scene.test.js
// Tests for Scene class

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { vec3 } from 'gl-matrix';
import { Scene } from '../../src/scene/scene.js';
import { Model } from '../../src/scene/model.js';
import { createCube, createSphere } from '../../src/sculpting/primitives.js';

describe('Scene', () => {
    let scene;

    beforeEach(() => {
        scene = new Scene();
    });

    describe('addModel', () => {
        it('adds model to models array', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);

            expect(scene.models).toContain(model);
            expect(scene.models.length).toBe(1);
        });

        it('returns the added model', () => {
            const model = new Model(createCube(1), 'Cube');
            const returned = scene.addModel(model);

            expect(returned).toBe(model);
        });

        it('calls onModelsChange callback', () => {
            const callback = vi.fn();
            scene.onModelsChange = callback;

            scene.addModel(new Model(createCube(1), 'Cube'));

            expect(callback).toHaveBeenCalled();
        });
    });

    describe('removeModel', () => {
        it('removes model from array', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);
            scene.removeModel(model);

            expect(scene.models).not.toContain(model);
            expect(scene.models.length).toBe(0);
        });

        it('clears selection if removed model was selected', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);
            scene.selectModel(model);
            scene.removeModel(model);

            expect(scene.selectedModel).toBeNull();
        });

        it('calls onModelsChange callback', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);

            const callback = vi.fn();
            scene.onModelsChange = callback;

            scene.removeModel(model);

            expect(callback).toHaveBeenCalled();
        });

        it('does nothing for non-existent model', () => {
            const model1 = new Model(createCube(1), 'Cube1');
            const model2 = new Model(createCube(1), 'Cube2');
            scene.addModel(model1);

            scene.removeModel(model2);

            expect(scene.models.length).toBe(1);
        });
    });

    describe('removeSelectedModel', () => {
        it('removes selected model', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);
            scene.selectModel(model);

            scene.removeSelectedModel();

            expect(scene.models.length).toBe(0);
        });

        it('does nothing if no selection', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);

            scene.removeSelectedModel();

            expect(scene.models.length).toBe(1);
        });
    });

    describe('selectModel', () => {
        it('sets selectedModel', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);
            scene.selectModel(model);

            expect(scene.selectedModel).toBe(model);
        });

        it('marks model as selected', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);
            scene.selectModel(model);

            expect(model.selected).toBe(true);
        });

        it('deselects previous model', () => {
            const model1 = new Model(createCube(1), 'Cube1');
            const model2 = new Model(createCube(1), 'Cube2');
            scene.addModel(model1);
            scene.addModel(model2);

            scene.selectModel(model1);
            scene.selectModel(model2);

            expect(model1.selected).toBe(false);
            expect(model2.selected).toBe(true);
        });

        it('can select null to deselect', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);
            scene.selectModel(model);
            scene.selectModel(null);

            expect(scene.selectedModel).toBeNull();
            expect(model.selected).toBe(false);
        });

        it('calls onSelectionChange callback', () => {
            const callback = vi.fn();
            scene.onSelectionChange = callback;

            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);
            scene.selectModel(model);

            expect(callback).toHaveBeenCalledWith(model);
        });
    });

    describe('getModelById', () => {
        it('finds model by id', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);

            const found = scene.getModelById(model.id);

            expect(found).toBe(model);
        });

        it('returns undefined for non-existent id', () => {
            const found = scene.getModelById(9999);

            expect(found).toBeUndefined();
        });
    });

    describe('clear', () => {
        it('removes all models', () => {
            scene.addModel(new Model(createCube(1), 'Cube1'));
            scene.addModel(new Model(createCube(1), 'Cube2'));

            scene.clear();

            expect(scene.models.length).toBe(0);
        });

        it('clears selection', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);
            scene.selectModel(model);

            scene.clear();

            expect(scene.selectedModel).toBeNull();
        });

        it('calls callbacks', () => {
            const selectionCallback = vi.fn();
            const modelsCallback = vi.fn();
            scene.onSelectionChange = selectionCallback;
            scene.onModelsChange = modelsCallback;

            scene.clear();

            expect(selectionCallback).toHaveBeenCalled();
            expect(modelsCallback).toHaveBeenCalled();
        });
    });

    describe('pick', () => {
        it('returns null for empty scene', () => {
            const ray = {
                origin: vec3.fromValues(0, 0, 5),
                direction: vec3.fromValues(0, 0, -1)
            };

            const hit = scene.pick(ray);

            expect(hit).toBeNull();
        });

        it('returns null when ray misses all models', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);

            const ray = {
                origin: vec3.fromValues(10, 10, 5),
                direction: vec3.fromValues(0, 0, -1)
            };

            const hit = scene.pick(ray);

            expect(hit).toBeNull();
        });

        it('returns hit info when ray hits model', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);

            const ray = {
                origin: vec3.fromValues(0, 0, 5),
                direction: vec3.fromValues(0, 0, -1)
            };

            const hit = scene.pick(ray);

            expect(hit).not.toBeNull();
            expect(hit.model).toBe(model);
            expect(hit.point).toBeDefined();
            expect(hit.distance).toBeGreaterThan(0);
        });

        it('returns closest model when multiple are hit', () => {
            const nearModel = new Model(createCube(1), 'Near');
            nearModel.setPosition(0, 0, 2);

            const farModel = new Model(createCube(1), 'Far');
            farModel.setPosition(0, 0, -2);

            scene.addModel(nearModel);
            scene.addModel(farModel);

            const ray = {
                origin: vec3.fromValues(0, 0, 10),
                direction: vec3.fromValues(0, 0, -1)
            };

            const hit = scene.pick(ray);

            expect(hit.model).toBe(nearModel);
        });
    });

    describe('pickForSculpting', () => {
        it('returns null when model is null', () => {
            const ray = {
                origin: vec3.fromValues(0, 0, 5),
                direction: vec3.fromValues(0, 0, -1)
            };

            const hit = scene.pickForSculpting(ray, null);

            expect(hit).toBeNull();
        });

        it('returns null when ray misses model', () => {
            const model = new Model(createCube(1), 'Cube');
            scene.addModel(model);

            const ray = {
                origin: vec3.fromValues(10, 10, 5),
                direction: vec3.fromValues(0, 0, -1)
            };

            const hit = scene.pickForSculpting(ray, model);

            expect(hit).toBeNull();
        });

        it('returns both world and local hit points', () => {
            const model = new Model(createCube(1), 'Cube');
            model.setPosition(5, 0, 0);
            scene.addModel(model);

            const ray = {
                origin: vec3.fromValues(5, 0, 5),
                direction: vec3.fromValues(0, 0, -1)
            };

            const hit = scene.pickForSculpting(ray, model);

            expect(hit).not.toBeNull();
            expect(hit.pointWorld).toBeDefined();
            expect(hit.pointLocal).toBeDefined();

            // World point should be near (5, 0, 0.5)
            expect(hit.pointWorld[0]).toBeCloseTo(5, 1);

            // Local point should be near (0, 0, 0.5)
            expect(hit.pointLocal[0]).toBeCloseTo(0, 1);
        });
    });
});
