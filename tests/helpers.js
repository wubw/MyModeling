// tests/helpers.js
// Shared test utilities for 3D geometry testing

import { expect } from 'vitest';

/**
 * Assert two vec3 arrays are approximately equal
 */
export function expectVec3Close(actual, expected, precision = 5) {
    expect(actual[0]).toBeCloseTo(expected[0], precision);
    expect(actual[1]).toBeCloseTo(expected[1], precision);
    expect(actual[2]).toBeCloseTo(expected[2], precision);
}

/**
 * Assert a mesh is valid (indices in range, normals unit length)
 */
export function assertValidMesh(mesh) {
    // Check we have data
    expect(mesh.vertexCount).toBeGreaterThan(0);
    expect(mesh.triangleCount).toBeGreaterThan(0);

    // All indices reference valid vertices
    for (let i = 0; i < mesh.indices.length; i++) {
        expect(mesh.indices[i]).toBeGreaterThanOrEqual(0);
        expect(mesh.indices[i]).toBeLessThan(mesh.vertexCount);
    }

    // All normals are approximately unit length
    for (let i = 0; i < mesh.vertexCount; i++) {
        const nx = mesh.normals[i * 3];
        const ny = mesh.normals[i * 3 + 1];
        const nz = mesh.normals[i * 3 + 2];
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
        expect(len).toBeCloseTo(1.0, 2);
    }
}

/**
 * Assert mesh has expected vertex and triangle counts
 */
export function assertMeshCounts(mesh, expectedVertices, expectedTriangles) {
    expect(mesh.vertexCount).toBe(expectedVertices);
    expect(mesh.triangleCount).toBe(expectedTriangles);
}

/**
 * Calculate the centroid of a mesh
 */
export function getMeshCentroid(mesh) {
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < mesh.vertexCount; i++) {
        cx += mesh.positions[i * 3];
        cy += mesh.positions[i * 3 + 1];
        cz += mesh.positions[i * 3 + 2];
    }
    return [cx / mesh.vertexCount, cy / mesh.vertexCount, cz / mesh.vertexCount];
}

/**
 * Get the bounding box of a mesh
 */
export function getMeshBounds(mesh) {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];

    for (let i = 0; i < mesh.vertexCount; i++) {
        const x = mesh.positions[i * 3];
        const y = mesh.positions[i * 3 + 1];
        const z = mesh.positions[i * 3 + 2];

        min[0] = Math.min(min[0], x);
        min[1] = Math.min(min[1], y);
        min[2] = Math.min(min[2], z);

        max[0] = Math.max(max[0], x);
        max[1] = Math.max(max[1], y);
        max[2] = Math.max(max[2], z);
    }

    return { min, max };
}

/**
 * Check if a value is approximately zero
 */
export function expectNearZero(value, precision = 5) {
    expect(Math.abs(value)).toBeLessThan(Math.pow(10, -precision));
}
