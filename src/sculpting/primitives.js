// src/sculpting/primitives.js
// Primitive shape generators: sphere, cube, cylinder, cone, torus

import { Mesh } from './mesh.js';

/**
 * Create a UV sphere
 */
export function createSphere(radius = 1, segments = 32, rings = 16) {
    const positions = [];
    const normals = [];
    const indices = [];

    for (let ring = 0; ring <= rings; ring++) {
        const theta = (ring * Math.PI) / rings;
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);

        for (let seg = 0; seg <= segments; seg++) {
            const phi = (seg * 2 * Math.PI) / segments;
            const sinPhi = Math.sin(phi);
            const cosPhi = Math.cos(phi);

            const x = cosPhi * sinTheta;
            const y = cosTheta;
            const z = sinPhi * sinTheta;

            positions.push(x * radius, y * radius, z * radius);
            normals.push(x, y, z);
        }
    }

    for (let ring = 0; ring < rings; ring++) {
        for (let seg = 0; seg < segments; seg++) {
            const current = ring * (segments + 1) + seg;
            const next = current + segments + 1;

            indices.push(current, next, current + 1);
            indices.push(current + 1, next, next + 1);
        }
    }

    return new Mesh(
        new Float32Array(positions),
        new Float32Array(normals),
        new Uint32Array(indices)
    );
}

/**
 * Create a cube/box
 */
export function createCube(size = 1) {
    const s = size / 2;

    // Each face has 4 vertices with proper normals
    const positions = new Float32Array([
        // Front face
        -s, -s,  s,   s, -s,  s,   s,  s,  s,  -s,  s,  s,
        // Back face
         s, -s, -s,  -s, -s, -s,  -s,  s, -s,   s,  s, -s,
        // Top face
        -s,  s,  s,   s,  s,  s,   s,  s, -s,  -s,  s, -s,
        // Bottom face
        -s, -s, -s,   s, -s, -s,   s, -s,  s,  -s, -s,  s,
        // Right face
         s, -s,  s,   s, -s, -s,   s,  s, -s,   s,  s,  s,
        // Left face
        -s, -s, -s,  -s, -s,  s,  -s,  s,  s,  -s,  s, -s,
    ]);

    const normals = new Float32Array([
        // Front
        0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1,
        // Back
        0, 0, -1,  0, 0, -1,  0, 0, -1,  0, 0, -1,
        // Top
        0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,
        // Bottom
        0, -1, 0,  0, -1, 0,  0, -1, 0,  0, -1, 0,
        // Right
        1, 0, 0,  1, 0, 0,  1, 0, 0,  1, 0, 0,
        // Left
        -1, 0, 0,  -1, 0, 0,  -1, 0, 0,  -1, 0, 0,
    ]);

    const indices = new Uint32Array([
        0,  1,  2,   0,  2,  3,   // Front
        4,  5,  6,   4,  6,  7,   // Back
        8,  9,  10,  8,  10, 11,  // Top
        12, 13, 14,  12, 14, 15,  // Bottom
        16, 17, 18,  16, 18, 19,  // Right
        20, 21, 22,  20, 22, 23,  // Left
    ]);

    return new Mesh(positions, normals, indices);
}

/**
 * Create a cylinder
 */
export function createCylinder(radius = 0.5, height = 2, segments = 32) {
    const positions = [];
    const normals = [];
    const indices = [];

    const halfHeight = height / 2;

    // Side vertices
    for (let i = 0; i <= segments; i++) {
        const theta = (i * 2 * Math.PI) / segments;
        const x = Math.cos(theta);
        const z = Math.sin(theta);

        // Bottom vertex
        positions.push(x * radius, -halfHeight, z * radius);
        normals.push(x, 0, z);

        // Top vertex
        positions.push(x * radius, halfHeight, z * radius);
        normals.push(x, 0, z);
    }

    // Side faces
    for (let i = 0; i < segments; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;

        indices.push(a, c, b);
        indices.push(b, c, d);
    }

    // Cap centers
    const bottomCenterIdx = positions.length / 3;
    positions.push(0, -halfHeight, 0);
    normals.push(0, -1, 0);

    const topCenterIdx = positions.length / 3;
    positions.push(0, halfHeight, 0);
    normals.push(0, 1, 0);

    // Cap vertices and faces
    for (let i = 0; i <= segments; i++) {
        const theta = (i * 2 * Math.PI) / segments;
        const x = Math.cos(theta);
        const z = Math.sin(theta);

        // Bottom cap vertex
        const bottomIdx = positions.length / 3;
        positions.push(x * radius, -halfHeight, z * radius);
        normals.push(0, -1, 0);

        // Top cap vertex
        const topIdx = positions.length / 3;
        positions.push(x * radius, halfHeight, z * radius);
        normals.push(0, 1, 0);

        if (i < segments) {
            // Bottom cap triangle
            indices.push(bottomCenterIdx, bottomIdx + 2, bottomIdx);
            // Top cap triangle
            indices.push(topCenterIdx, topIdx, topIdx + 2);
        }
    }

    return new Mesh(
        new Float32Array(positions),
        new Float32Array(normals),
        new Uint32Array(indices)
    );
}

/**
 * Create a cone
 */
export function createCone(radius = 0.5, height = 2, segments = 32) {
    const positions = [];
    const normals = [];
    const indices = [];

    const halfHeight = height / 2;
    const slope = radius / height;

    // Apex
    const apexIdx = 0;
    positions.push(0, halfHeight, 0);
    normals.push(0, 1, 0);

    // Side vertices
    for (let i = 0; i <= segments; i++) {
        const theta = (i * 2 * Math.PI) / segments;
        const x = Math.cos(theta);
        const z = Math.sin(theta);

        positions.push(x * radius, -halfHeight, z * radius);

        // Normal for cone side
        const nx = x;
        const ny = slope;
        const nz = z;
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
        normals.push(nx / len, ny / len, nz / len);
    }

    // Side faces
    for (let i = 0; i < segments; i++) {
        indices.push(apexIdx, i + 1, i + 2);
    }

    // Bottom cap center
    const bottomCenterIdx = positions.length / 3;
    positions.push(0, -halfHeight, 0);
    normals.push(0, -1, 0);

    // Bottom cap vertices
    for (let i = 0; i <= segments; i++) {
        const theta = (i * 2 * Math.PI) / segments;
        const x = Math.cos(theta);
        const z = Math.sin(theta);

        const idx = positions.length / 3;
        positions.push(x * radius, -halfHeight, z * radius);
        normals.push(0, -1, 0);

        if (i < segments) {
            indices.push(bottomCenterIdx, idx + 1, idx);
        }
    }

    return new Mesh(
        new Float32Array(positions),
        new Float32Array(normals),
        new Uint32Array(indices)
    );
}

/**
 * Create a torus
 */
export function createTorus(majorRadius = 0.7, minorRadius = 0.3, majorSegments = 32, minorSegments = 16) {
    const positions = [];
    const normals = [];
    const indices = [];

    for (let i = 0; i <= majorSegments; i++) {
        const u = (i * 2 * Math.PI) / majorSegments;
        const cosU = Math.cos(u);
        const sinU = Math.sin(u);

        for (let j = 0; j <= minorSegments; j++) {
            const v = (j * 2 * Math.PI) / minorSegments;
            const cosV = Math.cos(v);
            const sinV = Math.sin(v);

            const x = (majorRadius + minorRadius * cosV) * cosU;
            const y = minorRadius * sinV;
            const z = (majorRadius + minorRadius * cosV) * sinU;

            positions.push(x, y, z);

            // Normal
            const nx = cosV * cosU;
            const ny = sinV;
            const nz = cosV * sinU;
            normals.push(nx, ny, nz);
        }
    }

    for (let i = 0; i < majorSegments; i++) {
        for (let j = 0; j < minorSegments; j++) {
            const a = i * (minorSegments + 1) + j;
            const b = a + minorSegments + 1;
            const c = a + 1;
            const d = b + 1;

            indices.push(a, b, c);
            indices.push(c, b, d);
        }
    }

    return new Mesh(
        new Float32Array(positions),
        new Float32Array(normals),
        new Uint32Array(indices)
    );
}

/**
 * Create a plane
 */
export function createPlane(width = 2, height = 2, widthSegments = 1, heightSegments = 1) {
    const positions = [];
    const normals = [];
    const indices = [];

    const halfW = width / 2;
    const halfH = height / 2;

    for (let y = 0; y <= heightSegments; y++) {
        for (let x = 0; x <= widthSegments; x++) {
            const px = (x / widthSegments) * width - halfW;
            const py = 0;
            const pz = (y / heightSegments) * height - halfH;

            positions.push(px, py, pz);
            normals.push(0, 1, 0);
        }
    }

    for (let y = 0; y < heightSegments; y++) {
        for (let x = 0; x < widthSegments; x++) {
            const a = y * (widthSegments + 1) + x;
            const b = a + widthSegments + 1;
            const c = a + 1;
            const d = b + 1;

            indices.push(a, b, c);
            indices.push(c, b, d);
        }
    }

    return new Mesh(
        new Float32Array(positions),
        new Float32Array(normals),
        new Uint32Array(indices)
    );
}
