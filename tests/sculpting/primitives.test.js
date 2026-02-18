// tests/sculpting/primitives.test.js
// Tests for primitive shape generators

import { describe, it, expect } from 'vitest';
import { vec3 } from 'gl-matrix';
import {
    createSphere,
    createCube,
    createCylinder,
    createCone,
    createTorus,
    createPlane
} from '../../src/sculpting/primitives.js';
import { assertValidMesh, getMeshBounds, getMeshCentroid, expectVec3Close } from '../helpers.js';

describe('createSphere', () => {
    it('creates a valid mesh', () => {
        const sphere = createSphere(1, 16, 8);
        assertValidMesh(sphere);
    });

    it('is centered at origin', () => {
        const sphere = createSphere(1, 16, 8);
        const centroid = getMeshCentroid(sphere);
        // UV spheres have more vertices at poles, so centroid may be slightly off
        expectVec3Close(centroid, [0, 0, 0], 1);
    });

    it('has correct bounding box', () => {
        const radius = 1.5;
        const sphere = createSphere(radius, 32, 16);
        const bounds = getMeshBounds(sphere);

        expect(bounds.min[0]).toBeCloseTo(-radius, 1);
        expect(bounds.max[0]).toBeCloseTo(radius, 1);
        expect(bounds.min[1]).toBeCloseTo(-radius, 1);
        expect(bounds.max[1]).toBeCloseTo(radius, 1);
    });

    it('all vertices are at radius distance from center', () => {
        const radius = 2.0;
        const sphere = createSphere(radius, 16, 8);
        const v = vec3.create();

        for (let i = 0; i < sphere.vertexCount; i++) {
            sphere.getVertex(i, v);
            const dist = vec3.length(v);
            expect(dist).toBeCloseTo(radius, 3);
        }
    });
});

describe('createCube', () => {
    it('creates a valid mesh', () => {
        const cube = createCube(1);
        assertValidMesh(cube);
    });

    it('has 24 vertices (4 per face for proper normals)', () => {
        const cube = createCube(1);
        expect(cube.vertexCount).toBe(24);
    });

    it('has 12 triangles (2 per face)', () => {
        const cube = createCube(1);
        expect(cube.triangleCount).toBe(12);
    });

    it('is centered at origin', () => {
        const cube = createCube(1);
        const centroid = getMeshCentroid(cube);
        expectVec3Close(centroid, [0, 0, 0], 3);
    });

    it('has correct size', () => {
        const size = 2.0;
        const cube = createCube(size);
        const bounds = getMeshBounds(cube);

        const halfSize = size / 2;
        expect(bounds.min[0]).toBeCloseTo(-halfSize, 3);
        expect(bounds.max[0]).toBeCloseTo(halfSize, 3);
        expect(bounds.min[1]).toBeCloseTo(-halfSize, 3);
        expect(bounds.max[1]).toBeCloseTo(halfSize, 3);
        expect(bounds.min[2]).toBeCloseTo(-halfSize, 3);
        expect(bounds.max[2]).toBeCloseTo(halfSize, 3);
    });

    it('face normals point outward', () => {
        const cube = createCube(1);
        const n = vec3.create();
        const v = vec3.create();

        // For each vertex, normal should point same direction as vertex from center
        for (let i = 0; i < cube.vertexCount; i++) {
            cube.getVertex(i, v);
            cube.getNormal(i, n);

            // Normal should point generally outward
            const dot = vec3.dot(v, n);
            expect(dot).toBeGreaterThan(0);
        }
    });
});

describe('createCylinder', () => {
    it('creates a valid mesh', () => {
        const cylinder = createCylinder(0.5, 2, 16);
        assertValidMesh(cylinder);
    });

    it('has correct height', () => {
        const height = 3.0;
        const cylinder = createCylinder(0.5, height, 16);
        const bounds = getMeshBounds(cylinder);

        const halfHeight = height / 2;
        expect(bounds.min[1]).toBeCloseTo(-halfHeight, 2);
        expect(bounds.max[1]).toBeCloseTo(halfHeight, 2);
    });

    it('has correct radius', () => {
        const radius = 1.0;
        const cylinder = createCylinder(radius, 2, 16);
        const bounds = getMeshBounds(cylinder);

        expect(bounds.min[0]).toBeCloseTo(-radius, 2);
        expect(bounds.max[0]).toBeCloseTo(radius, 2);
        expect(bounds.min[2]).toBeCloseTo(-radius, 2);
        expect(bounds.max[2]).toBeCloseTo(radius, 2);
    });

    it('is centered at origin', () => {
        const cylinder = createCylinder(0.5, 2, 16);
        const centroid = getMeshCentroid(cylinder);
        expect(centroid[0]).toBeCloseTo(0, 1);
        expect(centroid[2]).toBeCloseTo(0, 1);
    });
});

describe('createCone', () => {
    it('creates a valid mesh', () => {
        const cone = createCone(0.5, 2, 16);
        assertValidMesh(cone);
    });

    it('apex is at top', () => {
        const height = 2.0;
        const cone = createCone(0.5, height, 16);
        const bounds = getMeshBounds(cone);

        expect(bounds.max[1]).toBeCloseTo(height / 2, 2);
    });

    it('base is at bottom', () => {
        const height = 2.0;
        const radius = 0.5;
        const cone = createCone(radius, height, 16);
        const bounds = getMeshBounds(cone);

        expect(bounds.min[1]).toBeCloseTo(-height / 2, 2);
        expect(bounds.min[0]).toBeCloseTo(-radius, 2);
        expect(bounds.max[0]).toBeCloseTo(radius, 2);
    });
});

describe('createTorus', () => {
    it('creates a valid mesh', () => {
        const torus = createTorus(1.0, 0.3, 16, 8);
        assertValidMesh(torus);
    });

    it('has correct major radius', () => {
        const majorRadius = 1.0;
        const minorRadius = 0.3;
        const torus = createTorus(majorRadius, minorRadius, 16, 8);
        const bounds = getMeshBounds(torus);

        const expectedSize = majorRadius + minorRadius;
        expect(bounds.max[0]).toBeCloseTo(expectedSize, 1);
        expect(bounds.max[2]).toBeCloseTo(expectedSize, 1);
    });

    it('hole in center exists', () => {
        const majorRadius = 1.0;
        const minorRadius = 0.2;
        const torus = createTorus(majorRadius, minorRadius, 32, 16);
        const v = vec3.create();

        // Check that no vertices are too close to center
        const minDist = majorRadius - minorRadius;
        for (let i = 0; i < torus.vertexCount; i++) {
            torus.getVertex(i, v);
            const distFromYAxis = Math.sqrt(v[0] * v[0] + v[2] * v[2]);
            expect(distFromYAxis).toBeGreaterThan(minDist - 0.1);
        }
    });
});

describe('createPlane', () => {
    it('creates a valid mesh', () => {
        const plane = createPlane(2, 2, 4, 4);
        assertValidMesh(plane);
    });

    it('is flat at y=0', () => {
        const plane = createPlane(2, 2, 4, 4);
        const v = vec3.create();

        for (let i = 0; i < plane.vertexCount; i++) {
            plane.getVertex(i, v);
            expect(v[1]).toBeCloseTo(0, 5);
        }
    });

    it('all normals point up', () => {
        const plane = createPlane(2, 2, 4, 4);
        const n = vec3.create();

        for (let i = 0; i < plane.vertexCount; i++) {
            plane.getNormal(i, n);
            expectVec3Close(n, [0, 1, 0], 3);
        }
    });

    it('has correct dimensions', () => {
        const width = 3.0;
        const height = 2.0;
        const plane = createPlane(width, height, 4, 4);
        const bounds = getMeshBounds(plane);

        expect(bounds.max[0] - bounds.min[0]).toBeCloseTo(width, 2);
        expect(bounds.max[2] - bounds.min[2]).toBeCloseTo(height, 2);
    });

    it('increases vertex count with segments', () => {
        const plane1 = createPlane(2, 2, 1, 1);
        const plane2 = createPlane(2, 2, 4, 4);

        expect(plane2.vertexCount).toBeGreaterThan(plane1.vertexCount);
    });
});
