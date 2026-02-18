// src/math/geometry.js
// Geometric calculations: ray-triangle intersection, normal computation

import { vec3 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';

/**
 * Ray-triangle intersection using Möller–Trumbore algorithm
 * @returns {number|null} Distance along ray to intersection, or null if no hit
 */
export function rayTriangleIntersect(rayOrigin, rayDir, v0, v1, v2) {
    const EPSILON = 0.000001;

    const edge1 = vec3.create();
    const edge2 = vec3.create();
    const h = vec3.create();
    const s = vec3.create();
    const q = vec3.create();

    vec3.subtract(edge1, v1, v0);
    vec3.subtract(edge2, v2, v0);
    vec3.cross(h, rayDir, edge2);

    const a = vec3.dot(edge1, h);
    if (a > -EPSILON && a < EPSILON) {
        return null; // Ray parallel to triangle
    }

    const f = 1.0 / a;
    vec3.subtract(s, rayOrigin, v0);
    const u = f * vec3.dot(s, h);
    if (u < 0.0 || u > 1.0) {
        return null;
    }

    vec3.cross(q, s, edge1);
    const v = f * vec3.dot(rayDir, q);
    if (v < 0.0 || u + v > 1.0) {
        return null;
    }

    const t = f * vec3.dot(edge2, q);
    if (t > EPSILON) {
        return t;
    }

    return null;
}

/**
 * Compute face normal from three vertices
 */
export function computeFaceNormal(v0, v1, v2, out) {
    const edge1 = vec3.create();
    const edge2 = vec3.create();

    vec3.subtract(edge1, v1, v0);
    vec3.subtract(edge2, v2, v0);
    vec3.cross(out, edge1, edge2);
    vec3.normalize(out, out);

    return out;
}

/**
 * Distance from point to point
 */
export function distance(a, b) {
    return vec3.distance(a, b);
}

/**
 * Smooth falloff function (hermite interpolation)
 * Returns 1 at center, 0 at radius
 */
export function smoothFalloff(dist, radius) {
    if (dist >= radius) return 0;
    const t = dist / radius;
    // Smooth hermite: 1 - 3t² + 2t³
    return 1 - t * t * (3 - 2 * t);
}
