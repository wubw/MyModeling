// src/loaders/obj-loader.js
// Load .obj files

import { Mesh } from '../sculpting/mesh.js';
import { vec3 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';

/**
 * Parse OBJ file content and return a Mesh
 */
export function parseOBJ(objText) {
    const positions = [];
    const normals = [];
    const texcoords = [];

    const vertexPositions = [];
    const vertexNormals = [];
    const indices = [];

    // Map from "v/vt/vn" string to vertex index
    const vertexMap = new Map();

    const lines = objText.split('\n');

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;

        const parts = trimmed.split(/\s+/);
        const cmd = parts[0];

        switch (cmd) {
            case 'v':
                positions.push([
                    parseFloat(parts[1]) || 0,
                    parseFloat(parts[2]) || 0,
                    parseFloat(parts[3]) || 0
                ]);
                break;

            case 'vn':
                normals.push([
                    parseFloat(parts[1]) || 0,
                    parseFloat(parts[2]) || 0,
                    parseFloat(parts[3]) || 0
                ]);
                break;

            case 'vt':
                texcoords.push([
                    parseFloat(parts[1]) || 0,
                    parseFloat(parts[2]) || 0
                ]);
                break;

            case 'f':
                // Face - can be triangles, quads, or n-gons
                const faceVertices = [];

                for (let i = 1; i < parts.length; i++) {
                    const vertexData = parts[i];
                    let vertexIndex;

                    if (vertexMap.has(vertexData)) {
                        vertexIndex = vertexMap.get(vertexData);
                    } else {
                        // Parse v/vt/vn format
                        const indices = vertexData.split('/');
                        const posIdx = parseInt(indices[0]) - 1;
                        const texIdx = indices[1] ? parseInt(indices[1]) - 1 : -1;
                        const normIdx = indices[2] ? parseInt(indices[2]) - 1 : -1;

                        vertexIndex = vertexPositions.length / 3;

                        // Position
                        const pos = positions[posIdx] || [0, 0, 0];
                        vertexPositions.push(pos[0], pos[1], pos[2]);

                        // Normal (will be computed if not provided)
                        if (normIdx >= 0 && normals[normIdx]) {
                            const norm = normals[normIdx];
                            vertexNormals.push(norm[0], norm[1], norm[2]);
                        } else {
                            // Placeholder - will compute later
                            vertexNormals.push(0, 1, 0);
                        }

                        vertexMap.set(vertexData, vertexIndex);
                    }

                    faceVertices.push(vertexIndex);
                }

                // Triangulate face (fan triangulation for convex polygons)
                for (let i = 1; i < faceVertices.length - 1; i++) {
                    indices.push(faceVertices[0], faceVertices[i], faceVertices[i + 1]);
                }
                break;
        }
    }

    // If no normals were provided, compute them
    if (normals.length === 0) {
        computeNormals(vertexPositions, vertexNormals, indices);
    }

    const mesh = new Mesh(
        new Float32Array(vertexPositions),
        new Float32Array(vertexNormals),
        new Uint32Array(indices)
    );

    return mesh;
}

/**
 * Compute smooth normals from positions and indices
 */
function computeNormals(positions, normals, indices) {
    const vertexCount = positions.length / 3;

    // Reset normals
    for (let i = 0; i < normals.length; i++) {
        normals[i] = 0;
    }

    const v0 = vec3.create();
    const v1 = vec3.create();
    const v2 = vec3.create();
    const edge1 = vec3.create();
    const edge2 = vec3.create();
    const faceNormal = vec3.create();

    // Accumulate face normals to vertices
    for (let i = 0; i < indices.length; i += 3) {
        const i0 = indices[i];
        const i1 = indices[i + 1];
        const i2 = indices[i + 2];

        vec3.set(v0, positions[i0 * 3], positions[i0 * 3 + 1], positions[i0 * 3 + 2]);
        vec3.set(v1, positions[i1 * 3], positions[i1 * 3 + 1], positions[i1 * 3 + 2]);
        vec3.set(v2, positions[i2 * 3], positions[i2 * 3 + 1], positions[i2 * 3 + 2]);

        vec3.subtract(edge1, v1, v0);
        vec3.subtract(edge2, v2, v0);
        vec3.cross(faceNormal, edge1, edge2);

        // Add to each vertex normal (area-weighted)
        for (const idx of [i0, i1, i2]) {
            normals[idx * 3] += faceNormal[0];
            normals[idx * 3 + 1] += faceNormal[1];
            normals[idx * 3 + 2] += faceNormal[2];
        }
    }

    // Normalize
    for (let i = 0; i < vertexCount; i++) {
        const x = normals[i * 3];
        const y = normals[i * 3 + 1];
        const z = normals[i * 3 + 2];
        const len = Math.sqrt(x * x + y * y + z * z);
        if (len > 0) {
            normals[i * 3] /= len;
            normals[i * 3 + 1] /= len;
            normals[i * 3 + 2] /= len;
        } else {
            normals[i * 3 + 1] = 1; // Default up
        }
    }
}

/**
 * Load OBJ file from URL
 */
export async function loadOBJ(url) {
    const response = await fetch(url);
    const text = await response.text();
    return parseOBJ(text);
}

/**
 * Load OBJ from File object (for file input)
 */
export function loadOBJFromFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const mesh = parseOBJ(reader.result);
                resolve(mesh);
            } catch (e) {
                reject(e);
            }
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsText(file);
    });
}
