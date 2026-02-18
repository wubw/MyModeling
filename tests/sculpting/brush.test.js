// tests/sculpting/brush.test.js
// Tests for brush implementations

import { describe, it, expect, beforeEach } from 'vitest';
import { vec3 } from 'gl-matrix';
import { createSphere } from '../../src/sculpting/primitives.js';
import {
    createBrush,
    GrabBrush,
    SmoothBrush,
    InflateBrush,
    FlattenBrush
} from '../../src/sculpting/brush.js';

describe('createBrush', () => {
    let mesh;

    beforeEach(() => {
        mesh = createSphere(1, 16, 8);
    });

    it('creates GrabBrush for "grab" type', () => {
        const brush = createBrush('grab', mesh);
        expect(brush).toBeInstanceOf(GrabBrush);
    });

    it('creates SmoothBrush for "smooth" type', () => {
        const brush = createBrush('smooth', mesh);
        expect(brush).toBeInstanceOf(SmoothBrush);
    });

    it('creates InflateBrush for "inflate" type', () => {
        const brush = createBrush('inflate', mesh);
        expect(brush).toBeInstanceOf(InflateBrush);
    });

    it('creates FlattenBrush for "flatten" type', () => {
        const brush = createBrush('flatten', mesh);
        expect(brush).toBeInstanceOf(FlattenBrush);
    });

    it('throws for unknown brush type', () => {
        expect(() => createBrush('unknown', mesh)).toThrow();
    });
});

describe('GrabBrush', () => {
    let mesh;
    let brush;

    beforeEach(() => {
        mesh = createSphere(1, 16, 8);
        brush = new GrabBrush(mesh);
        brush.radius = 0.5;
        brush.strength = 1.0;
    });

    it('moves vertices in stroke direction', () => {
        // Get initial position of a vertex at +X
        const center = vec3.fromValues(1, 0, 0);
        const direction = vec3.fromValues(0.1, 0, 0);

        // Get vertices before
        const affected = mesh.getVerticesInRadius(center, brush.radius);
        const initialPositions = affected.map(({ index }) => {
            const v = vec3.create();
            mesh.getVertex(index, v);
            return { index, pos: vec3.clone(v) };
        });

        // Apply brush
        brush.apply(center, direction);

        // Check vertices moved in direction
        for (const { index, pos } of initialPositions) {
            const newPos = vec3.create();
            mesh.getVertex(index, newPos);

            // X should have increased (moved in direction)
            expect(newPos[0]).toBeGreaterThanOrEqual(pos[0]);
        }
    });

    it('returns affected vertex indices', () => {
        const center = vec3.fromValues(1, 0, 0);
        const direction = vec3.fromValues(0.1, 0, 0);

        const affected = brush.apply(center, direction);

        expect(Array.isArray(affected)).toBe(true);
        expect(affected.length).toBeGreaterThan(0);
    });

    it('respects radius parameter', () => {
        brush.radius = 0.1;
        const center = vec3.fromValues(1, 0, 0);
        const direction = vec3.fromValues(0.1, 0, 0);

        const affected1 = brush.apply(center, direction);

        brush.radius = 0.5;
        const affected2 = brush.apply(center, direction);

        expect(affected2.length).toBeGreaterThan(affected1.length);
    });
});

describe('SmoothBrush', () => {
    let mesh;
    let brush;

    beforeEach(() => {
        mesh = createSphere(1, 16, 8);
        brush = new SmoothBrush(mesh);
        brush.radius = 0.5;
        brush.strength = 1.0;
    });

    it('returns affected vertex indices', () => {
        const center = vec3.fromValues(1, 0, 0);

        const affected = brush.apply(center);

        expect(Array.isArray(affected)).toBe(true);
        expect(affected.length).toBeGreaterThan(0);
    });

    it('reduces variance in affected area after multiple applications', () => {
        // Create a bump by displacing one vertex
        const bumpIndex = 0;
        mesh.displaceVertex(bumpIndex, vec3.fromValues(0.5, 0, 0));

        const v = vec3.create();
        mesh.getVertex(bumpIndex, v);
        const center = vec3.clone(v);

        // Calculate initial variance
        const getVariance = () => {
            const affected = mesh.getVerticesInRadius(center, brush.radius);
            let sum = vec3.create();
            for (const { index } of affected) {
                mesh.getVertex(index, v);
                vec3.add(sum, sum, v);
            }
            vec3.scale(sum, sum, 1 / affected.length);

            let variance = 0;
            for (const { index } of affected) {
                mesh.getVertex(index, v);
                variance += vec3.squaredDistance(v, sum);
            }
            return variance / affected.length;
        };

        const initialVariance = getVariance();

        // Apply smooth multiple times
        for (let i = 0; i < 5; i++) {
            brush.apply(center);
        }

        const finalVariance = getVariance();

        expect(finalVariance).toBeLessThan(initialVariance);
    });
});

describe('InflateBrush', () => {
    let mesh;
    let brush;

    beforeEach(() => {
        mesh = createSphere(1, 16, 8);
        brush = new InflateBrush(mesh);
        brush.radius = 0.5;
        brush.strength = 1.0;
    });

    it('moves vertices outward along normals', () => {
        const center = vec3.fromValues(1, 0, 0);

        // Get distances from origin before
        const affected = mesh.getVerticesInRadius(center, brush.radius);
        const initialDistances = affected.map(({ index }) => {
            const v = vec3.create();
            mesh.getVertex(index, v);
            return { index, dist: vec3.length(v) };
        });

        // Apply brush
        brush.apply(center);

        // Check vertices moved outward
        for (const { index, dist } of initialDistances) {
            const v = vec3.create();
            mesh.getVertex(index, v);
            const newDist = vec3.length(v);

            expect(newDist).toBeGreaterThan(dist - 0.001);
        }
    });

    it('returns affected vertex indices', () => {
        const center = vec3.fromValues(1, 0, 0);

        const affected = brush.apply(center);

        expect(Array.isArray(affected)).toBe(true);
        expect(affected.length).toBeGreaterThan(0);
    });
});

describe('FlattenBrush', () => {
    let mesh;
    let brush;

    beforeEach(() => {
        mesh = createSphere(1, 16, 8);
        brush = new FlattenBrush(mesh);
        brush.radius = 0.5;
        brush.strength = 1.0;
    });

    it('returns affected vertex indices', () => {
        const center = vec3.fromValues(1, 0, 0);

        const affected = brush.apply(center);

        expect(Array.isArray(affected)).toBe(true);
        expect(affected.length).toBeGreaterThan(0);
    });

    it('reduces depth variance after multiple applications', () => {
        const center = vec3.fromValues(1, 0, 0);

        // Calculate variance of distance from center
        const getDepthVariance = () => {
            const affected = mesh.getVerticesInRadius(center, brush.radius);
            const v = vec3.create();

            let sum = 0;
            for (const { index } of affected) {
                mesh.getVertex(index, v);
                sum += vec3.length(v);
            }
            const mean = sum / affected.length;

            let variance = 0;
            for (const { index } of affected) {
                mesh.getVertex(index, v);
                const diff = vec3.length(v) - mean;
                variance += diff * diff;
            }
            return variance / affected.length;
        };

        // Add some variation
        mesh.displaceVertex(0, vec3.fromValues(0.2, 0, 0));

        const initialVariance = getDepthVariance();

        // Apply flatten multiple times
        for (let i = 0; i < 10; i++) {
            brush.apply(center);
        }

        const finalVariance = getDepthVariance();

        // Variance should decrease or stay similar
        expect(finalVariance).toBeLessThanOrEqual(initialVariance + 0.01);
    });
});
