// src/sculpting/mesh.js
// Mesh data structure with vertex manipulation for sculpting

import { vec3 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';

export class Mesh {
    constructor(positions, normals, indices) {
        this.positions = positions;  // Float32Array [x,y,z, x,y,z, ...]
        this.normals = normals;      // Float32Array [nx,ny,nz, ...]
        this.indices = indices;      // Uint32Array [i0,i1,i2, ...]
        this.vertexCount = positions.length / 3;
        this.triangleCount = indices.length / 3;

        // Build adjacency for normal recalculation
        this.buildAdjacency();
    }

    buildAdjacency() {
        // For each vertex, store which triangles use it
        this.vertexTriangles = new Array(this.vertexCount);
        for (let i = 0; i < this.vertexCount; i++) {
            this.vertexTriangles[i] = [];
        }

        for (let t = 0; t < this.triangleCount; t++) {
            const i0 = this.indices[t * 3];
            const i1 = this.indices[t * 3 + 1];
            const i2 = this.indices[t * 3 + 2];
            this.vertexTriangles[i0].push(t);
            this.vertexTriangles[i1].push(t);
            this.vertexTriangles[i2].push(t);
        }
    }

    getVertex(index, out) {
        out[0] = this.positions[index * 3];
        out[1] = this.positions[index * 3 + 1];
        out[2] = this.positions[index * 3 + 2];
        return out;
    }

    setVertex(index, pos) {
        this.positions[index * 3] = pos[0];
        this.positions[index * 3 + 1] = pos[1];
        this.positions[index * 3 + 2] = pos[2];
    }

    getNormal(index, out) {
        out[0] = this.normals[index * 3];
        out[1] = this.normals[index * 3 + 1];
        out[2] = this.normals[index * 3 + 2];
        return out;
    }

    setNormal(index, normal) {
        this.normals[index * 3] = normal[0];
        this.normals[index * 3 + 1] = normal[1];
        this.normals[index * 3 + 2] = normal[2];
    }

    getTriangleVertices(triIndex, v0, v1, v2) {
        const i0 = this.indices[triIndex * 3];
        const i1 = this.indices[triIndex * 3 + 1];
        const i2 = this.indices[triIndex * 3 + 2];
        this.getVertex(i0, v0);
        this.getVertex(i1, v1);
        this.getVertex(i2, v2);
    }

    /**
     * Find all vertices within radius of center point
     * Returns array of { index, distance }
     */
    getVerticesInRadius(center, radius) {
        const results = [];
        const v = vec3.create();

        for (let i = 0; i < this.vertexCount; i++) {
            this.getVertex(i, v);
            const dist = vec3.distance(v, center);
            if (dist <= radius) {
                results.push({ index: i, distance: dist });
            }
        }

        return results;
    }

    /**
     * Displace a vertex by an offset vector
     */
    displaceVertex(index, offset) {
        this.positions[index * 3] += offset[0];
        this.positions[index * 3 + 1] += offset[1];
        this.positions[index * 3 + 2] += offset[2];
    }

    /**
     * Clone this mesh
     */
    clone() {
        return new Mesh(
            new Float32Array(this.positions),
            new Float32Array(this.normals),
            new Uint32Array(this.indices)
        );
    }

    /**
     * Recalculate normals for affected vertices
     * Uses area-weighted average of adjacent face normals
     */
    recalculateNormals(affectedIndices) {
        const faceNormal = vec3.create();
        const edge1 = vec3.create();
        const edge2 = vec3.create();
        const v0 = vec3.create();
        const v1 = vec3.create();
        const v2 = vec3.create();

        // Collect all triangles that need recalculation
        const trianglesToUpdate = new Set();
        for (const idx of affectedIndices) {
            for (const triIdx of this.vertexTriangles[idx]) {
                trianglesToUpdate.add(triIdx);
            }
        }

        // Collect all vertices in those triangles
        const verticesToUpdate = new Set();
        for (const triIdx of trianglesToUpdate) {
            verticesToUpdate.add(this.indices[triIdx * 3]);
            verticesToUpdate.add(this.indices[triIdx * 3 + 1]);
            verticesToUpdate.add(this.indices[triIdx * 3 + 2]);
        }

        // Recalculate normals for affected vertices
        for (const vertIdx of verticesToUpdate) {
            const normal = vec3.create();

            for (const triIdx of this.vertexTriangles[vertIdx]) {
                this.getTriangleVertices(triIdx, v0, v1, v2);

                vec3.subtract(edge1, v1, v0);
                vec3.subtract(edge2, v2, v0);
                vec3.cross(faceNormal, edge1, edge2);
                // Don't normalize - length encodes area weight

                vec3.add(normal, normal, faceNormal);
            }

            vec3.normalize(normal, normal);
            this.setNormal(vertIdx, normal);
        }
    }
}

/**
 * Create a UV sphere mesh
 */
export function createSphere(radius, segments, rings) {
    const positions = [];
    const normals = [];
    const indices = [];

    // Generate vertices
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

    // Generate indices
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
