# WebGL Sculpting Tool Design

**Date:** 2026-02-18
**Status:** Approved

## Overview

A browser-based 3D sculpting application built on raw WebGL2 for learning purposes. Targets beginners/hobbyists who want an intuitive introduction to digital sculpting.

## Goals

- Learn WebGL2 fundamentals through practical application
- Create a usable sculpting tool with essential features
- Clean, modular architecture that teaches one concept per file
- No frameworks for rendering—raw WebGL with gl-matrix for math

## Non-Goals

- Professional-grade performance or high-poly support
- Backend services, user accounts, or cloud saves
- Comprehensive brush library or advanced features
- Mobile/touch support (desktop focus)

## Technical Decisions

| Aspect | Decision | Rationale |
|--------|----------|-----------|
| Rendering | Raw WebGL2 | Educational—learn the fundamentals |
| Math | gl-matrix library | Avoid reinventing matrix math |
| UI | Plain HTML/CSS | Keep focus on WebGL, not frameworks |
| Architecture | Modular ES modules | One concept per file |
| Shading | Matcap | Simple clay look, no lighting math |
| Export | OBJ only | Universal format, simple to implement |

## Project Structure

```
mymodeling/
├── index.html              # Single page entry point
├── src/
│   ├── core/
│   │   ├── gl-context.js   # WebGL2 context setup
│   │   ├── shader.js       # Shader compilation and linking
│   │   ├── buffer.js       # VBO/VAO management
│   │   └── texture.js      # Texture loading for matcap
│   ├── math/
│   │   └── geometry.js     # Ray-triangle intersection, normals
│   ├── sculpting/
│   │   ├── mesh.js         # Indexed mesh data structure
│   │   ├── brush.js        # Brush implementations
│   │   └── picker.js       # Mouse-to-3D raycasting
│   ├── rendering/
│   │   ├── camera.js       # Orbit camera controls
│   │   └── renderer.js     # Render loop and draw calls
│   ├── ui/
│   │   └── toolbar.js      # Brush selection, parameters
│   └── app.js              # Main entry, wires components
├── shaders/
│   ├── matcap.vert         # Vertex shader
│   └── matcap.frag         # Fragment shader
└── assets/
    └── matcap.png          # Matcap texture
```

## Architecture

### Core WebGL Layer

**gl-context.js**
- Initialize WebGL2 context with fallback error handling
- Handle canvas resize with device pixel ratio
- Expose GL context to other modules

**shader.js**
- Compile vertex and fragment shaders
- Link shader programs
- Cache uniform and attribute locations
- Type-aware `setUniform()` helper

**buffer.js**
- Create and manage Vertex Buffer Objects
- Support dynamic updates via `bufferSubData`
- Handle indexed geometry with Element Array Buffers

### Mesh Data Structure

```javascript
class Mesh {
  positions: Float32Array   // Vertex positions [x,y,z, x,y,z, ...]
  normals: Float32Array     // Vertex normals [nx,ny,nz, ...]
  indices: Uint32Array      // Triangle indices

  getVerticesInRadius(center, radius)  // Find affected vertices
  displaceVertex(index, offset)        // Move single vertex
  recalculateNormals(affectedIndices)  // Update only changed normals
}
```

**Starting Mesh:** UV sphere with ~5,000 vertices—enough detail for sculpting, performant for learning.

### Brush System

Four essential brushes for a minimal viable sculpting experience:

| Brush | Effect | Algorithm |
|-------|--------|-----------|
| **Grab** | Pull geometry | Displace vertices toward cursor with distance falloff |
| **Smooth** | Average bumps | Replace vertex with weighted average of neighbors |
| **Inflate** | Puff outward | Move vertices along their normals |
| **Flatten** | Create planes | Project vertices onto average plane |

**Brush Parameters:**
- `radius` — Area of effect in world units
- `strength` — Displacement magnitude (0-1)
- `falloff` — Smooth distance falloff from brush center

**Stroke Processing:**
1. Mouse down: Begin stroke, record position
2. Mouse move: Apply brush at fixed intervals (not every frame)
3. Mouse up: End stroke, update GPU buffers

### Rendering

**Matcap Shading**

Matcap (material capture) uses surface normals to sample a pre-baked lighting texture. Produces a clay-like appearance with zero lighting calculations.

```glsl
// Fragment shader
vec2 matcapUV = normalize(viewNormal).xy * 0.5 + 0.5;
vec3 color = texture(uMatcap, matcapUV).rgb;
```

**Render Loop**
- Use `requestAnimationFrame`
- Only render when camera moves or mesh changes (dirty flag)
- Clear with neutral background color

### Camera

Orbit camera with standard 3D app controls:

| Input | Action |
|-------|--------|
| Left drag | Orbit around focus point |
| Scroll wheel | Zoom in/out |
| Middle drag | Pan (optional, future) |

Camera stores spherical coordinates (radius, theta, phi) and converts to view matrix via gl-matrix.

### User Interface

```
┌────────────────────────────────────────────────┐
│ [Grab] [Smooth] [Inflate] [Flatten]   [Export] │
├────────────────────────────────────────────────┤
│                                                │
│                                                │
│              WebGL Canvas                      │
│              (fills viewport)                  │
│                                                │
│                                                │
├────────────────────────────────────────────────┤
│ Radius: ═══●════    Strength: ════●═══        │
└────────────────────────────────────────────────┘
```

- **Top toolbar:** Brush buttons with active state highlight, export button
- **Canvas:** Full remaining viewport
- **Bottom bar:** Radius and strength sliders

Implementation: Plain HTML/CSS with event-based communication to app.js.

### Export

OBJ format export generates a downloadable text file:

```obj
# Exported from WebGL Sculpt
v 0.000000 1.000000 0.000000
v 1.000000 0.000000 0.000000
...
vn 0.000000 1.000000 0.000000
vn 0.707107 0.707107 0.000000
...
f 1//1 2//2 3//3
...
```

Triggered by Export button → Blob creation → `<a download>` click.

## Data Flow

```
User Input (mouse/keyboard)
        │
        ▼
   ┌─────────┐
   │ Toolbar │ ←── brush selection, parameters
   └────┬────┘
        │
        ▼
   ┌─────────┐      ┌─────────┐
   │  Brush  │ ───► │  Mesh   │ ←── vertex manipulation
   └─────────┘      └────┬────┘
                         │
                         ▼
                   ┌──────────┐
                   │ Renderer │ ←── GPU buffer updates
                   └────┬─────┘
                        │
                        ▼
                   WebGL Canvas
```

## Key Implementation Notes

1. **Performance:** Only update GPU buffers for changed vertices, not entire mesh
2. **Normals:** Recalculate only affected vertex normals after brush stroke
3. **Picking:** Use raycasting against triangles (not GPU picking) for simplicity
4. **Memory:** Float32Array and Uint32Array for typed, efficient storage
5. **Modularity:** Each file should be understandable in isolation

## Future Enhancements (Out of Scope)

- Undo/redo history
- Subdivision/decimation
- Multiple matcap textures
- STL/glTF export
- Symmetry mode
- Custom brushes

## Dependencies

- **gl-matrix** (~3.4.0): Matrix and vector math
- No other runtime dependencies

## Browser Support

- Chrome, Firefox, Edge (modern versions with WebGL2)
- No IE11 or Safari <15 support needed
