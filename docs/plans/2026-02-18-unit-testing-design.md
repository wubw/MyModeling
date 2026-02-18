# Unit Testing Design for 3D Modeling Code

**Date:** 2026-02-18
**Status:** Approved

## Overview

Add unit tests to catch regressions in the WebGL sculpting tool. Focus on testable pure logic (math, mesh operations, I/O) while skipping WebGL-dependent code.

## Goals

- Catch regressions when modifying code
- Comprehensive coverage of math, mesh, primitives, and OBJ I/O
- Fast test execution for quick feedback

## Non-Goals

- Testing WebGL rendering code (shaders, buffers, renderer)
- Visual regression testing
- End-to-end browser testing

## Technical Decisions

| Aspect | Decision | Rationale |
|--------|----------|-----------|
| Framework | Vitest | Native ES modules, fast, Jest-compatible API |
| WebGL Code | Skip | Too complex to mock, low ROI |
| gl-matrix | npm + alias | Same library, different loader |
| Precision | toBeCloseTo(5) | Floating-point safe comparisons |

## Test Structure

```
tests/
├── math/
│   └── geometry.test.js      # Ray intersection, normals, falloff
├── sculpting/
│   ├── mesh.test.js          # Mesh operations, adjacency
│   ├── primitives.test.js    # Sphere, cube, cylinder generation
│   └── brush.test.js         # Brush algorithms
├── scene/
│   ├── model.test.js         # Transforms, bounding box
│   └── scene.test.js         # Model management
├── loaders/
│   └── obj-loader.test.js    # OBJ parsing
├── export/
│   └── obj.test.js           # OBJ export
├── fixtures/
│   ├── cube.obj              # Sample OBJ files for testing
│   └── triangle.obj
└── helpers.js                # Shared test utilities
```

## Test Coverage Plan

### geometry.js

| Function | Test Cases |
|----------|------------|
| `rayTriangleIntersect` | Hit center, hit edge, miss, parallel ray, behind origin |
| `smoothFalloff` | At center (=1), at radius (=0), midpoint, beyond radius |
| `computeFaceNormal` | Right-hand rule direction, degenerate triangle |

### mesh.js

| Function | Test Cases |
|----------|------------|
| `getVertex/setVertex` | Round-trip consistency |
| `getVerticesInRadius` | Finds correct vertices, respects radius boundary |
| `displaceVertex` | Adds offset correctly |
| `recalculateNormals` | Normals remain unit length, point outward |
| `clone` | Deep copy, modifications don't affect original |
| `buildAdjacency` | Correct triangle lists per vertex |

### primitives.js

| Function | Test Cases |
|----------|------------|
| `createSphere` | Correct vertex count formula, normals point outward |
| `createCube` | 24 vertices, 12 triangles, face normals correct |
| `createCylinder` | Has top/bottom caps, side normals horizontal |
| `createCone` | Apex at top, base cap present |
| `createTorus` | Closed mesh, correct topology |
| `createPlane` | Flat Y=0, normals up |

### brush.js

| Function | Test Cases |
|----------|------------|
| `GrabBrush.apply` | Vertices move toward stroke direction |
| `SmoothBrush.apply` | Reduces variance in affected area |
| `InflateBrush.apply` | Vertices move along normals |
| `FlattenBrush.apply` | Affected vertices approach common plane |

### obj-loader.js

| Function | Test Cases |
|----------|------------|
| `parseOBJ` | Simple triangle, cube with normals, quad triangulation |
| `parseOBJ` | Handles comments, empty lines |
| `parseOBJ` | Negative indices (relative) |

### obj.js (export)

| Function | Test Cases |
|----------|------------|
| `exportOBJ` | Outputs valid OBJ format |
| `exportSceneOBJ` | Multiple objects with transforms |
| Round-trip | export → parse → compare vertex counts |

### model.js

| Function | Test Cases |
|----------|------------|
| `setPosition/setRotation/setScale` | Matrix updates correctly |
| `getBoundingBox` | Correct min/max in world space |
| `clone` | Independent copy with same transform |

### scene.js

| Function | Test Cases |
|----------|------------|
| `addModel/removeModel` | List updates correctly |
| `selectModel` | Selection state changes |
| `pick` | Returns closest hit model |

## Testing Patterns

### Float Comparison

Never use exact equality for floating-point:

```javascript
// Bad
expect(result).toBe(1.0);

// Good
expect(result).toBeCloseTo(1.0, 5);
```

### Vector Comparison Helper

```javascript
// tests/helpers.js
export function expectVec3Close(actual, expected, precision = 5) {
  expect(actual[0]).toBeCloseTo(expected[0], precision);
  expect(actual[1]).toBeCloseTo(expected[1], precision);
  expect(actual[2]).toBeCloseTo(expected[2], precision);
}
```

### Mesh Validity Assertion

```javascript
// tests/helpers.js
export function assertValidMesh(mesh) {
  // All indices reference valid vertices
  for (let i = 0; i < mesh.indices.length; i++) {
    expect(mesh.indices[i]).toBeLessThan(mesh.vertexCount);
    expect(mesh.indices[i]).toBeGreaterThanOrEqual(0);
  }

  // All normals are unit length
  for (let i = 0; i < mesh.vertexCount; i++) {
    const nx = mesh.normals[i * 3];
    const ny = mesh.normals[i * 3 + 1];
    const nz = mesh.normals[i * 3 + 2];
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
    expect(len).toBeCloseTo(1.0, 3);
  }
}
```

### Round-Trip Testing

```javascript
it('OBJ export/import preserves mesh', () => {
  const original = createCube(1);
  const objText = exportOBJ(original);
  const parsed = parseOBJ(objText);

  expect(parsed.vertexCount).toBe(original.vertexCount);
  expect(parsed.triangleCount).toBe(original.triangleCount);
});
```

## Configuration

### package.json additions

```json
{
  "type": "module",
  "devDependencies": {
    "vitest": "^1.0.0",
    "gl-matrix": "^3.4.3"
  },
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run",
    "test:coverage": "vitest run --coverage"
  }
}
```

### vitest.config.js

```javascript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
  },
  resolve: {
    alias: {
      'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm': 'gl-matrix'
    }
  }
});
```

## Files to Create

1. `package.json` — Project config with test scripts
2. `vitest.config.js` — Vitest configuration with gl-matrix alias
3. `tests/helpers.js` — Shared test utilities
4. `tests/math/geometry.test.js`
5. `tests/sculpting/mesh.test.js`
6. `tests/sculpting/primitives.test.js`
7. `tests/sculpting/brush.test.js`
8. `tests/scene/model.test.js`
9. `tests/scene/scene.test.js`
10. `tests/loaders/obj-loader.test.js`
11. `tests/export/obj.test.js`
12. `tests/fixtures/triangle.obj`
13. `tests/fixtures/cube.obj`

## Running Tests

```bash
# Install dependencies
npm install

# Run tests in watch mode
npm test

# Run tests once
npm run test:run

# Run with coverage
npm run test:coverage
```
