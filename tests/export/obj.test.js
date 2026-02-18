// tests/export/obj.test.js
// Tests for OBJ export

import { describe, it, expect } from 'vitest';
import { vec3 } from 'gl-matrix';
import { exportOBJ, exportSceneOBJ } from '../../src/export/obj.js';
import { parseOBJ } from '../../src/loaders/obj-loader.js';
import { createCube, createSphere } from '../../src/sculpting/primitives.js';
import { Scene } from '../../src/scene/scene.js';
import { Model } from '../../src/scene/model.js';
import { assertValidMesh } from '../helpers.js';

describe('exportOBJ', () => {
    it('exports valid OBJ format', () => {
        const mesh = createCube(1);
        const obj = exportOBJ(mesh);

        // Should contain vertices
        expect(obj).toContain('v ');

        // Should contain normals
        expect(obj).toContain('vn ');

        // Should contain faces
        expect(obj).toContain('f ');
    });

    it('exports correct number of vertices', () => {
        const mesh = createCube(1);
        const obj = exportOBJ(mesh);

        const vertexLines = obj.split('\n').filter(line => line.startsWith('v '));

        expect(vertexLines.length).toBe(mesh.vertexCount);
    });

    it('exports correct number of normals', () => {
        const mesh = createCube(1);
        const obj = exportOBJ(mesh);

        const normalLines = obj.split('\n').filter(line => line.startsWith('vn '));

        expect(normalLines.length).toBe(mesh.vertexCount);
    });

    it('exports correct number of faces', () => {
        const mesh = createCube(1);
        const obj = exportOBJ(mesh);

        const faceLines = obj.split('\n').filter(line => line.startsWith('f '));

        expect(faceLines.length).toBe(mesh.triangleCount);
    });

    it('exports header comment', () => {
        const mesh = createCube(1);
        const obj = exportOBJ(mesh);

        expect(obj.startsWith('#')).toBe(true);
    });
});

describe('exportSceneOBJ', () => {
    it('exports all models', () => {
        const scene = new Scene();
        scene.addModel(new Model(createCube(1), 'Cube'));
        scene.addModel(new Model(createSphere(1, 8, 4), 'Sphere'));

        const obj = exportSceneOBJ(scene);

        expect(obj).toContain('o Cube');
        expect(obj).toContain('o Sphere');
    });

    it('exports model count in header', () => {
        const scene = new Scene();
        scene.addModel(new Model(createCube(1), 'Cube'));
        scene.addModel(new Model(createCube(1), 'Cube2'));

        const obj = exportSceneOBJ(scene);

        expect(obj).toContain('Models: 2');
    });

    it('applies translation to vertices', () => {
        const scene = new Scene();
        const model = new Model(createCube(1), 'Cube');
        model.setPosition(10, 0, 0);
        scene.addModel(model);

        const obj = exportSceneOBJ(scene);

        // Parse and check vertices are translated
        const mesh = parseOBJ(obj);
        const v = vec3.create();
        mesh.getVertex(0, v);

        // Vertex X should be around 10 (offset by cube half-size)
        expect(v[0]).toBeGreaterThan(9);
    });

    it('applies scale to vertices', () => {
        const scene = new Scene();
        const model = new Model(createCube(1), 'Cube');
        model.setScale(2);
        scene.addModel(model);

        const obj = exportSceneOBJ(scene);
        const mesh = parseOBJ(obj);

        // Find max X coordinate
        let maxX = -Infinity;
        const v = vec3.create();
        for (let i = 0; i < mesh.vertexCount; i++) {
            mesh.getVertex(i, v);
            maxX = Math.max(maxX, v[0]);
        }

        // Original cube has half-size 0.5, scaled by 2 = 1.0
        expect(maxX).toBeCloseTo(1.0, 1);
    });

    it('handles empty scene', () => {
        const scene = new Scene();
        const obj = exportSceneOBJ(scene);

        expect(obj).toContain('Models: 0');
        expect(obj).not.toContain('f ');
    });
});

describe('OBJ round-trip', () => {
    it('preserves vertex count through export/import', () => {
        const original = createCube(1);
        const obj = exportOBJ(original);
        const imported = parseOBJ(obj);

        expect(imported.vertexCount).toBe(original.vertexCount);
    });

    it('preserves triangle count through export/import', () => {
        const original = createCube(1);
        const obj = exportOBJ(original);
        const imported = parseOBJ(obj);

        expect(imported.triangleCount).toBe(original.triangleCount);
    });

    it('produces valid mesh after round-trip', () => {
        const original = createSphere(1, 16, 8);
        const obj = exportOBJ(original);
        const imported = parseOBJ(obj);

        assertValidMesh(imported);
    });

    it('preserves approximate vertex positions', () => {
        const original = createCube(1);
        const obj = exportOBJ(original);
        const imported = parseOBJ(obj);

        const vOriginal = vec3.create();
        const vImported = vec3.create();

        // Check a few vertices
        for (let i = 0; i < Math.min(5, original.vertexCount); i++) {
            original.getVertex(i, vOriginal);
            imported.getVertex(i, vImported);

            expect(vImported[0]).toBeCloseTo(vOriginal[0], 4);
            expect(vImported[1]).toBeCloseTo(vOriginal[1], 4);
            expect(vImported[2]).toBeCloseTo(vOriginal[2], 4);
        }
    });

    it('scene export/import preserves combined geometry', () => {
        const scene = new Scene();

        const cube = new Model(createCube(1), 'Cube');
        cube.setPosition(-2, 0, 0);

        const sphere = new Model(createSphere(1, 8, 4), 'Sphere');
        sphere.setPosition(2, 0, 0);

        scene.addModel(cube);
        scene.addModel(sphere);

        const expectedTotalTriangles = cube.mesh.triangleCount + sphere.mesh.triangleCount;

        const obj = exportSceneOBJ(scene);
        const imported = parseOBJ(obj);

        expect(imported.triangleCount).toBe(expectedTotalTriangles);
    });
});
