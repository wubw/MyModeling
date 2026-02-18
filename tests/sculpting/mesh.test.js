// tests/sculpting/mesh.test.js
// Tests for Mesh class

import { describe, it, expect, beforeEach } from 'vitest';
import { vec3 } from 'gl-matrix';
import { Mesh, createSphere } from '../../src/sculpting/mesh.js';
import { expectVec3Close, assertValidMesh } from '../helpers.js';

describe('Mesh', () => {
    let simpleMesh;

    beforeEach(() => {
        // Simple triangle mesh for testing
        const positions = new Float32Array([
            0, 0, 0,    // vertex 0
            1, 0, 0,    // vertex 1
            0.5, 1, 0,  // vertex 2
        ]);
        const normals = new Float32Array([
            0, 0, 1,
            0, 0, 1,
            0, 0, 1,
        ]);
        const indices = new Uint32Array([0, 1, 2]);

        simpleMesh = new Mesh(positions, normals, indices);
    });

    describe('constructor', () => {
        it('sets correct vertex and triangle counts', () => {
            expect(simpleMesh.vertexCount).toBe(3);
            expect(simpleMesh.triangleCount).toBe(1);
        });

        it('builds adjacency on construction', () => {
            expect(simpleMesh.vertexTriangles).toBeDefined();
            expect(simpleMesh.vertexTriangles.length).toBe(3);
            // All vertices belong to triangle 0
            expect(simpleMesh.vertexTriangles[0]).toContain(0);
            expect(simpleMesh.vertexTriangles[1]).toContain(0);
            expect(simpleMesh.vertexTriangles[2]).toContain(0);
        });
    });

    describe('getVertex/setVertex', () => {
        it('gets correct vertex position', () => {
            const v = vec3.create();
            simpleMesh.getVertex(1, v);
            expectVec3Close(v, [1, 0, 0]);
        });

        it('sets vertex position correctly', () => {
            const newPos = vec3.fromValues(2, 3, 4);
            simpleMesh.setVertex(1, newPos);

            const v = vec3.create();
            simpleMesh.getVertex(1, v);
            expectVec3Close(v, [2, 3, 4]);
        });

        it('round-trips position correctly', () => {
            const original = vec3.fromValues(1.5, 2.5, 3.5);
            simpleMesh.setVertex(0, original);

            const retrieved = vec3.create();
            simpleMesh.getVertex(0, retrieved);

            expectVec3Close(retrieved, original);
        });
    });

    describe('getNormal/setNormal', () => {
        it('gets correct normal', () => {
            const n = vec3.create();
            simpleMesh.getNormal(0, n);
            expectVec3Close(n, [0, 0, 1]);
        });

        it('sets normal correctly', () => {
            const newNormal = vec3.fromValues(0, 1, 0);
            simpleMesh.setNormal(0, newNormal);

            const n = vec3.create();
            simpleMesh.getNormal(0, n);
            expectVec3Close(n, [0, 1, 0]);
        });
    });

    describe('getTriangleVertices', () => {
        it('retrieves all three vertices of a triangle', () => {
            const v0 = vec3.create();
            const v1 = vec3.create();
            const v2 = vec3.create();

            simpleMesh.getTriangleVertices(0, v0, v1, v2);

            expectVec3Close(v0, [0, 0, 0]);
            expectVec3Close(v1, [1, 0, 0]);
            expectVec3Close(v2, [0.5, 1, 0]);
        });
    });

    describe('getVerticesInRadius', () => {
        it('finds vertices within radius', () => {
            const center = vec3.fromValues(0, 0, 0);
            const results = simpleMesh.getVerticesInRadius(center, 0.6);

            // Should find vertex 0 (at origin)
            expect(results.length).toBe(1);
            expect(results[0].index).toBe(0);
            expect(results[0].distance).toBeCloseTo(0, 5);
        });

        it('finds multiple vertices in larger radius', () => {
            const center = vec3.fromValues(0.5, 0, 0);
            const results = simpleMesh.getVerticesInRadius(center, 1.0);

            // Should find multiple vertices (all 3 are within distance 1.0 of center)
            expect(results.length).toBeGreaterThanOrEqual(2);
        });

        it('returns empty array when no vertices in radius', () => {
            const center = vec3.fromValues(10, 10, 10);
            const results = simpleMesh.getVerticesInRadius(center, 0.5);

            expect(results.length).toBe(0);
        });

        it('includes distance in results', () => {
            const center = vec3.fromValues(0, 0, 0);
            const results = simpleMesh.getVerticesInRadius(center, 2.0);

            for (const result of results) {
                expect(result.distance).toBeDefined();
                expect(result.distance).toBeGreaterThanOrEqual(0);
            }
        });
    });

    describe('displaceVertex', () => {
        it('adds offset to vertex position', () => {
            const offset = vec3.fromValues(1, 2, 3);
            simpleMesh.displaceVertex(0, offset);

            const v = vec3.create();
            simpleMesh.getVertex(0, v);
            expectVec3Close(v, [1, 2, 3]);
        });

        it('accumulates multiple displacements', () => {
            const offset1 = vec3.fromValues(1, 0, 0);
            const offset2 = vec3.fromValues(0, 1, 0);

            simpleMesh.displaceVertex(0, offset1);
            simpleMesh.displaceVertex(0, offset2);

            const v = vec3.create();
            simpleMesh.getVertex(0, v);
            expectVec3Close(v, [1, 1, 0]);
        });
    });

    describe('clone', () => {
        it('creates a new mesh with same data', () => {
            const cloned = simpleMesh.clone();

            expect(cloned.vertexCount).toBe(simpleMesh.vertexCount);
            expect(cloned.triangleCount).toBe(simpleMesh.triangleCount);
        });

        it('creates independent copy of positions', () => {
            const cloned = simpleMesh.clone();

            // Modify original
            simpleMesh.displaceVertex(0, vec3.fromValues(100, 0, 0));

            // Clone should be unaffected
            const v = vec3.create();
            cloned.getVertex(0, v);
            expectVec3Close(v, [0, 0, 0]);
        });

        it('creates independent copy of normals', () => {
            const cloned = simpleMesh.clone();

            // Modify original
            simpleMesh.setNormal(0, vec3.fromValues(1, 0, 0));

            // Clone should be unaffected
            const n = vec3.create();
            cloned.getNormal(0, n);
            expectVec3Close(n, [0, 0, 1]);
        });
    });

    describe('recalculateNormals', () => {
        it('updates normals to unit length', () => {
            // Displace a vertex
            simpleMesh.displaceVertex(2, vec3.fromValues(0, 0, 1));

            // Recalculate normals
            simpleMesh.recalculateNormals([2]);

            // Check all normals are unit length
            for (let i = 0; i < simpleMesh.vertexCount; i++) {
                const n = vec3.create();
                simpleMesh.getNormal(i, n);
                const len = vec3.length(n);
                expect(len).toBeCloseTo(1.0, 3);
            }
        });
    });
});

describe('createSphere', () => {
    it('creates a valid mesh', () => {
        const sphere = createSphere(1, 16, 8);
        assertValidMesh(sphere);
    });

    it('creates expected vertex count', () => {
        const segments = 16;
        const rings = 8;
        const sphere = createSphere(1, segments, rings);

        // Formula: (segments + 1) * (rings + 1)
        const expectedVertices = (segments + 1) * (rings + 1);
        expect(sphere.vertexCount).toBe(expectedVertices);
    });

    it('normals point outward from center', () => {
        const sphere = createSphere(1, 16, 8);
        const v = vec3.create();
        const n = vec3.create();

        for (let i = 0; i < sphere.vertexCount; i++) {
            sphere.getVertex(i, v);
            sphere.getNormal(i, n);

            // Normalize vertex position to get expected normal direction
            const expectedDir = vec3.create();
            vec3.normalize(expectedDir, v);

            // Normal should point in same direction as vertex from center
            const dot = vec3.dot(n, expectedDir);
            expect(dot).toBeGreaterThan(0.99);
        }
    });

    it('respects radius parameter', () => {
        const radius = 2.5;
        const sphere = createSphere(radius, 16, 8);
        const v = vec3.create();

        for (let i = 0; i < sphere.vertexCount; i++) {
            sphere.getVertex(i, v);
            const dist = vec3.length(v);
            expect(dist).toBeCloseTo(radius, 3);
        }
    });
});
