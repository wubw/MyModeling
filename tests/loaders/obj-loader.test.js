// tests/loaders/obj-loader.test.js
// Tests for OBJ file parser

import { describe, it, expect } from 'vitest';
import { parseOBJ } from '../../src/loaders/obj-loader.js';
import { assertValidMesh, expectVec3Close } from '../helpers.js';
import { vec3 } from 'gl-matrix';
import fs from 'fs';
import path from 'path';

describe('parseOBJ', () => {
    describe('basic parsing', () => {
        it('parses simple triangle', () => {
            const obj = `
                v 0 0 0
                v 1 0 0
                v 0.5 1 0
                f 1 2 3
            `;

            const mesh = parseOBJ(obj);

            expect(mesh.vertexCount).toBe(3);
            expect(mesh.triangleCount).toBe(1);
        });

        it('parses vertices correctly', () => {
            const obj = `
                v 1.5 2.5 3.5
                v -1 -2 -3
                v 0 0 0
                f 1 2 3
            `;

            const mesh = parseOBJ(obj);
            const v = vec3.create();

            mesh.getVertex(0, v);
            expectVec3Close(v, [1.5, 2.5, 3.5]);

            mesh.getVertex(1, v);
            expectVec3Close(v, [-1, -2, -3]);
        });

        it('parses normals when provided', () => {
            const obj = `
                v 0 0 0
                v 1 0 0
                v 0.5 1 0
                vn 0 0 1
                vn 0 0 1
                vn 0 0 1
                f 1//1 2//2 3//3
            `;

            const mesh = parseOBJ(obj);
            const n = vec3.create();

            mesh.getNormal(0, n);
            expectVec3Close(n, [0, 0, 1]);
        });

        it('handles comments', () => {
            const obj = `
                # This is a comment
                v 0 0 0
                # Another comment
                v 1 0 0
                v 0.5 1 0
                f 1 2 3
            `;

            const mesh = parseOBJ(obj);

            expect(mesh.vertexCount).toBe(3);
        });

        it('handles empty lines', () => {
            const obj = `
                v 0 0 0

                v 1 0 0

                v 0.5 1 0

                f 1 2 3
            `;

            const mesh = parseOBJ(obj);

            expect(mesh.vertexCount).toBe(3);
        });
    });

    describe('face formats', () => {
        it('parses faces with just vertex indices', () => {
            const obj = `
                v 0 0 0
                v 1 0 0
                v 0.5 1 0
                f 1 2 3
            `;

            const mesh = parseOBJ(obj);
            expect(mesh.triangleCount).toBe(1);
        });

        it('parses faces with vertex/texture indices', () => {
            const obj = `
                v 0 0 0
                v 1 0 0
                v 0.5 1 0
                vt 0 0
                vt 1 0
                vt 0.5 1
                f 1/1 2/2 3/3
            `;

            const mesh = parseOBJ(obj);
            expect(mesh.triangleCount).toBe(1);
        });

        it('parses faces with vertex//normal indices', () => {
            const obj = `
                v 0 0 0
                v 1 0 0
                v 0.5 1 0
                vn 0 0 1
                f 1//1 2//1 3//1
            `;

            const mesh = parseOBJ(obj);
            expect(mesh.triangleCount).toBe(1);
        });

        it('parses faces with vertex/texture/normal indices', () => {
            const obj = `
                v 0 0 0
                v 1 0 0
                v 0.5 1 0
                vt 0 0
                vt 1 0
                vt 0.5 1
                vn 0 0 1
                f 1/1/1 2/2/1 3/3/1
            `;

            const mesh = parseOBJ(obj);
            expect(mesh.triangleCount).toBe(1);
        });
    });

    describe('quad triangulation', () => {
        it('triangulates quads into 2 triangles', () => {
            const obj = `
                v 0 0 0
                v 1 0 0
                v 1 1 0
                v 0 1 0
                f 1 2 3 4
            `;

            const mesh = parseOBJ(obj);

            expect(mesh.triangleCount).toBe(2);
        });

        it('triangulates n-gons', () => {
            const obj = `
                v 0 0 0
                v 1 0 0
                v 1.5 0.5 0
                v 1 1 0
                v 0 1 0
                f 1 2 3 4 5
            `;

            const mesh = parseOBJ(obj);

            // Pentagon should become 3 triangles (n-2)
            expect(mesh.triangleCount).toBe(3);
        });
    });

    describe('computed normals', () => {
        it('computes normals when not provided', () => {
            const obj = `
                v 0 0 0
                v 1 0 0
                v 0.5 1 0
                f 1 2 3
            `;

            const mesh = parseOBJ(obj);

            // Check normals exist and are unit length
            const n = vec3.create();
            mesh.getNormal(0, n);

            const len = vec3.length(n);
            expect(len).toBeCloseTo(1.0, 3);
        });
    });

    describe('fixture files', () => {
        it('parses triangle.obj fixture', () => {
            const fixtureDir = path.join(process.cwd(), 'tests', 'fixtures');
            const content = fs.readFileSync(path.join(fixtureDir, 'triangle.obj'), 'utf-8');

            const mesh = parseOBJ(content);

            assertValidMesh(mesh);
            expect(mesh.vertexCount).toBe(3);
            expect(mesh.triangleCount).toBe(1);
        });

        it('parses cube.obj fixture', () => {
            const fixtureDir = path.join(process.cwd(), 'tests', 'fixtures');
            const content = fs.readFileSync(path.join(fixtureDir, 'cube.obj'), 'utf-8');

            const mesh = parseOBJ(content);

            assertValidMesh(mesh);
            expect(mesh.triangleCount).toBe(12); // 6 faces * 2 triangles
        });
    });
});
