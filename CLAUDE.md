# CLAUDE.md - WebGL Sculpting Tool

This file provides guidance for Claude Code when working in this repository.

## Build & Test Commands

```bash
# Install dependencies
npm install

# Run tests in watch mode
npm test

# Run tests once (CI mode)
npm run test:run

# Run tests with coverage
npm run test:coverage

# Run a single test file
npx vitest run tests/math/geometry.test.js

# Run tests matching a pattern
npx vitest run -t "createSphere"
```

## Running the Application

This is a client-side web application. Serve `index.html` with any static server:

```bash
# Using Python
python -m http.server 8000

# Using Node.js
npx serve .
```

Then open `http://localhost:8000` in a browser with WebGL2 support.

## Architecture Overview

```
src/
├── core/           # WebGL2 abstractions (context, shaders, buffers, textures)
├── math/           # Geometry utilities (ray-triangle intersection, falloff)
├── sculpting/      # Mesh manipulation (Mesh class, brushes, primitives, picker)
├── scene/          # Multi-model support (Model, Scene classes)
├── rendering/      # Camera and renderer
├── loaders/        # File format parsers (OBJ)
├── export/         # File format exporters (OBJ)
├── ui/             # Toolbar and UI components
├── shaders/        # GLSL vertex/fragment shaders
└── app.js          # Application entry point
```

### Key Modules

- **Mesh** (`src/sculpting/mesh.js`): Core data structure holding vertex positions, normals, and indices. Provides vertex manipulation and adjacency data.

- **Brushes** (`src/sculpting/brush.js`): Four sculpting tools - Grab, Smooth, Inflate, Flatten. Each brush modifies vertices within a radius using smooth falloff.

- **Primitives** (`src/sculpting/primitives.js`): Factory functions for sphere, cube, cylinder, cone, torus, and plane meshes.

- **Scene** (`src/scene/scene.js`): Manages multiple models with selection. Each Model has position, rotation, and scale transforms.

- **Camera** (`src/rendering/camera.js`): Orbit camera with zoom, pan, and rotation. Provides `screenToRay()` for mouse picking.

- **OBJ Export** (`src/export/obj.js`): Exports single mesh or entire scene to OBJ format with world-space transforms applied.

## Testing Strategy

Tests cover all non-WebGL code. WebGL rendering is excluded since it requires browser context.

### Test Organization

```
tests/
├── helpers.js              # Shared utilities (assertValidMesh, expectVec3Close)
├── fixtures/               # Sample OBJ files for parsing tests
├── math/geometry.test.js   # Ray-triangle intersection, falloff functions
├── sculpting/
│   ├── mesh.test.js        # Mesh class operations
│   ├── brush.test.js       # Brush algorithms
│   └── primitives.test.js  # Primitive shape generation
├── scene/
│   ├── model.test.js       # Model transforms
│   └── scene.test.js       # Scene management
├── loaders/obj-loader.test.js  # OBJ parsing
└── export/obj.test.js      # OBJ export and round-trip
```

### CDN Import Aliasing

Source files import gl-matrix from CDN for browser use:
```javascript
import { vec3, mat4 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';
```

Vitest aliases this to the npm package in `vitest.config.js`:
```javascript
resolve: {
  alias: {
    'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm': 'gl-matrix'
  }
}
```

## Code Patterns

### Vector/Matrix Operations

Use gl-matrix for all 3D math. Always pass output vectors to avoid allocations in hot paths:

```javascript
const v = vec3.create();
mesh.getVertex(i, v);  // Fills v with vertex data
```

### Mesh Modification

When modifying vertices, always recalculate normals for affected vertices:

```javascript
const affected = brush.apply(mesh, center, radius, direction);
mesh.recalculateNormals(affected);
```

### Model Transforms

Models store transforms as separate position/rotation/scale. Use `getModelMatrix()` to get the combined 4x4 transform:

```javascript
const modelMatrix = model.getModelMatrix();
```

## Design Documents

- `docs/plans/2026-02-18-webgl-sculpting-tool-design.md` - Original design spec
- `docs/plans/2026-02-18-modeling-features.md` - Multi-model features spec
- `docs/plans/2026-02-18-unit-testing-design.md` - Testing strategy

## Common Tasks

### Adding a New Brush

1. Create brush class in `src/sculpting/brush.js` extending the brush pattern
2. Add tests in `tests/sculpting/brush.test.js`
3. Register in toolbar (`src/ui/toolbar.js`)

### Adding a New Primitive

1. Add factory function in `src/sculpting/primitives.js`
2. Add tests in `tests/sculpting/primitives.test.js`
3. Add UI button in `src/ui/toolbar.js`

### Adding Export Format

1. Create exporter in `src/export/`
2. Add tests with round-trip verification
3. Add download function in `src/app.js`
