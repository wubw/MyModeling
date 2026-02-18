// tests/math/geometry.test.js
// Tests for geometry math functions

import { describe, it, expect } from 'vitest';
import { vec3 } from 'gl-matrix';
import {
    rayTriangleIntersect,
    computeFaceNormal,
    smoothFalloff
} from '../../src/math/geometry.js';
import { expectVec3Close } from '../helpers.js';

describe('rayTriangleIntersect', () => {
    // Triangle in XY plane at Z=0
    const v0 = vec3.fromValues(-1, -1, 0);
    const v1 = vec3.fromValues(1, -1, 0);
    const v2 = vec3.fromValues(0, 1, 0);

    it('detects hit at triangle center', () => {
        const origin = vec3.fromValues(0, 0, 5);
        const dir = vec3.fromValues(0, 0, -1);

        const dist = rayTriangleIntersect(origin, dir, v0, v1, v2);

        expect(dist).not.toBeNull();
        expect(dist).toBeCloseTo(5.0, 5);
    });

    it('detects hit near triangle edge', () => {
        const origin = vec3.fromValues(0.5, -0.5, 3);
        const dir = vec3.fromValues(0, 0, -1);

        const dist = rayTriangleIntersect(origin, dir, v0, v1, v2);

        expect(dist).not.toBeNull();
        expect(dist).toBeCloseTo(3.0, 5);
    });

    it('returns null when ray misses triangle', () => {
        const origin = vec3.fromValues(5, 5, 5);
        const dir = vec3.fromValues(0, 0, -1);

        const dist = rayTriangleIntersect(origin, dir, v0, v1, v2);

        expect(dist).toBeNull();
    });

    it('returns null for parallel ray', () => {
        const origin = vec3.fromValues(0, 0, 5);
        const dir = vec3.fromValues(1, 0, 0); // Parallel to triangle plane

        const dist = rayTriangleIntersect(origin, dir, v0, v1, v2);

        expect(dist).toBeNull();
    });

    it('returns null when triangle is behind ray origin', () => {
        const origin = vec3.fromValues(0, 0, -5);
        const dir = vec3.fromValues(0, 0, -1); // Pointing away from triangle

        const dist = rayTriangleIntersect(origin, dir, v0, v1, v2);

        expect(dist).toBeNull();
    });

    it('detects hit from opposite direction', () => {
        const origin = vec3.fromValues(0, 0, -5);
        const dir = vec3.fromValues(0, 0, 1); // Pointing toward triangle

        const dist = rayTriangleIntersect(origin, dir, v0, v1, v2);

        expect(dist).not.toBeNull();
        expect(dist).toBeCloseTo(5.0, 5);
    });
});

describe('computeFaceNormal', () => {
    it('computes correct normal for XY plane triangle', () => {
        const v0 = vec3.fromValues(0, 0, 0);
        const v1 = vec3.fromValues(1, 0, 0);
        const v2 = vec3.fromValues(0, 1, 0);
        const out = vec3.create();

        computeFaceNormal(v0, v1, v2, out);

        // Should point in +Z direction (right-hand rule)
        expectVec3Close(out, [0, 0, 1]);
    });

    it('computes correct normal for XZ plane triangle', () => {
        const v0 = vec3.fromValues(0, 0, 0);
        const v1 = vec3.fromValues(1, 0, 0);
        const v2 = vec3.fromValues(0, 0, 1);
        const out = vec3.create();

        computeFaceNormal(v0, v1, v2, out);

        // Should point in -Y direction (right-hand rule)
        expectVec3Close(out, [0, -1, 0]);
    });

    it('returns unit length normal', () => {
        const v0 = vec3.fromValues(0, 0, 0);
        const v1 = vec3.fromValues(5, 0, 0);
        const v2 = vec3.fromValues(0, 3, 0);
        const out = vec3.create();

        computeFaceNormal(v0, v1, v2, out);

        const len = vec3.length(out);
        expect(len).toBeCloseTo(1.0, 5);
    });
});

describe('smoothFalloff', () => {
    it('returns 1 at center (distance = 0)', () => {
        const result = smoothFalloff(0, 1.0);
        expect(result).toBeCloseTo(1.0, 5);
    });

    it('returns 0 at radius boundary', () => {
        const result = smoothFalloff(1.0, 1.0);
        expect(result).toBeCloseTo(0.0, 5);
    });

    it('returns 0 beyond radius', () => {
        const result = smoothFalloff(1.5, 1.0);
        expect(result).toBe(0);
    });

    it('returns smooth value at midpoint', () => {
        const result = smoothFalloff(0.5, 1.0);
        // Hermite interpolation at t=0.5: 1 - 0.25*(3 - 1) = 0.5
        expect(result).toBeCloseTo(0.5, 5);
    });

    it('decreases monotonically from center to edge', () => {
        const radius = 1.0;
        let prev = 1.0;

        for (let d = 0.1; d <= radius; d += 0.1) {
            const curr = smoothFalloff(d, radius);
            expect(curr).toBeLessThan(prev);
            prev = curr;
        }
    });
});
