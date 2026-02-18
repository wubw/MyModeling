# WebGL Sculpting Tool Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a browser-based 3D sculpting application with raw WebGL2 for learning purposes.

**Architecture:** Modular ES modules where each file teaches one WebGL concept. Core layer handles GL context, shaders, and buffers. Sculpting layer manages mesh data and brush operations. Rendering layer handles camera and draw calls.

**Tech Stack:** Raw WebGL2, gl-matrix for math, vanilla HTML/CSS for UI, ES modules.

---

## Task 1: Project Setup and HTML Shell

**Files:**
- Create: `index.html`
- Create: `src/app.js`

**Step 1: Create index.html with canvas and UI structure**

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>WebGL Sculpt</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: #1a1a1a;
            color: #fff;
            height: 100vh;
            display: flex;
            flex-direction: column;
            overflow: hidden;
        }
        #toolbar {
            display: flex;
            gap: 8px;
            padding: 12px;
            background: #2a2a2a;
            border-bottom: 1px solid #3a3a3a;
        }
        .brush-btn {
            padding: 8px 16px;
            border: 1px solid #4a4a4a;
            background: #333;
            color: #fff;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
        }
        .brush-btn:hover {
            background: #444;
        }
        .brush-btn.active {
            background: #0066cc;
            border-color: #0077ee;
        }
        #export-btn {
            margin-left: auto;
            background: #2a5a2a;
            border-color: #3a6a3a;
        }
        #export-btn:hover {
            background: #3a6a3a;
        }
        #canvas-container {
            flex: 1;
            position: relative;
        }
        #glcanvas {
            width: 100%;
            height: 100%;
            display: block;
        }
        #bottom-bar {
            display: flex;
            gap: 24px;
            padding: 12px 24px;
            background: #2a2a2a;
            border-top: 1px solid #3a3a3a;
        }
        .slider-group {
            display: flex;
            align-items: center;
            gap: 12px;
        }
        .slider-group label {
            font-size: 14px;
            min-width: 70px;
        }
        .slider-group input[type="range"] {
            width: 150px;
        }
    </style>
</head>
<body>
    <div id="toolbar">
        <button class="brush-btn active" data-brush="grab">Grab</button>
        <button class="brush-btn" data-brush="smooth">Smooth</button>
        <button class="brush-btn" data-brush="inflate">Inflate</button>
        <button class="brush-btn" data-brush="flatten">Flatten</button>
        <button class="brush-btn" id="export-btn">Export OBJ</button>
    </div>
    <div id="canvas-container">
        <canvas id="glcanvas"></canvas>
    </div>
    <div id="bottom-bar">
        <div class="slider-group">
            <label>Radius:</label>
            <input type="range" id="radius-slider" min="0.05" max="0.5" step="0.01" value="0.15">
        </div>
        <div class="slider-group">
            <label>Strength:</label>
            <input type="range" id="strength-slider" min="0.1" max="1.0" step="0.05" value="0.5">
        </div>
    </div>
    <script type="module" src="src/app.js"></script>
</body>
</html>
```

**Step 2: Create minimal app.js entry point**

```javascript
// src/app.js
// Main entry point - wires all components together

console.log('WebGL Sculpt starting...');

const canvas = document.getElementById('glcanvas');
const gl = canvas.getContext('webgl2');

if (!gl) {
    alert('WebGL2 not supported in this browser');
    throw new Error('WebGL2 not supported');
}

console.log('WebGL2 context created successfully');
```

**Step 3: Test in browser**

Open `index.html` in browser (use a local server like `npx serve .` or VS Code Live Server).
Expected: See dark UI with toolbar, canvas area, and bottom bar. Console shows "WebGL2 context created successfully".

**Step 4: Commit**

```bash
git init
git add index.html src/app.js
git commit -m "feat: project setup with HTML shell and WebGL2 context check"
```

---

## Task 2: GL Context Module

**Files:**
- Create: `src/core/gl-context.js`
- Modify: `src/app.js`

**Step 1: Create gl-context.js**

```javascript
// src/core/gl-context.js
// WebGL2 context initialization and canvas management

let gl = null;
let canvas = null;

export function initGL(canvasId) {
    canvas = document.getElementById(canvasId);
    if (!canvas) {
        throw new Error(`Canvas element '${canvasId}' not found`);
    }

    gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: true,
        depth: true,
        preserveDrawingBuffer: false
    });

    if (!gl) {
        throw new Error('WebGL2 not supported in this browser');
    }

    // Set up viewport to match canvas size
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Enable depth testing for 3D
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    // Set clear color to neutral gray
    gl.clearColor(0.18, 0.18, 0.18, 1.0);

    return gl;
}

export function resizeCanvas() {
    const displayWidth = canvas.clientWidth;
    const displayHeight = canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;

    const width = Math.floor(displayWidth * dpr);
    const height = Math.floor(displayHeight * dpr);

    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        if (gl) {
            gl.viewport(0, 0, width, height);
        }
    }
}

export function getGL() {
    if (!gl) {
        throw new Error('GL context not initialized. Call initGL() first.');
    }
    return gl;
}

export function getCanvas() {
    return canvas;
}

export function clear() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
}
```

**Step 2: Update app.js to use the module**

```javascript
// src/app.js
// Main entry point - wires all components together

import { initGL, clear } from './core/gl-context.js';

console.log('WebGL Sculpt starting...');

const gl = initGL('glcanvas');
console.log('WebGL2 context initialized');

// Test clear
clear();
console.log('Canvas cleared to background color');
```

**Step 3: Test in browser**

Refresh page. Expected: Canvas shows dark gray background (#2e2e2e), console shows initialization messages.

**Step 4: Commit**

```bash
git add src/core/gl-context.js src/app.js
git commit -m "feat: add GL context module with resize handling"
```

---

## Task 3: Shader Module

**Files:**
- Create: `src/core/shader.js`
- Create: `shaders/matcap.vert`
- Create: `shaders/matcap.frag`

**Step 1: Create shader.js**

```javascript
// src/core/shader.js
// Shader compilation, linking, and uniform management

import { getGL } from './gl-context.js';

export class ShaderProgram {
    constructor(vertexSource, fragmentSource) {
        const gl = getGL();

        const vertexShader = this.compileShader(gl.VERTEX_SHADER, vertexSource);
        const fragmentShader = this.compileShader(gl.FRAGMENT_SHADER, fragmentSource);

        this.program = gl.createProgram();
        gl.attachShader(this.program, vertexShader);
        gl.attachShader(this.program, fragmentShader);
        gl.linkProgram(this.program);

        if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
            const error = gl.getProgramInfoLog(this.program);
            gl.deleteProgram(this.program);
            throw new Error(`Shader program link failed: ${error}`);
        }

        // Clean up individual shaders after linking
        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);

        // Cache for uniform and attribute locations
        this.uniforms = {};
        this.attributes = {};
    }

    compileShader(type, source) {
        const gl = getGL();
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);

        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            const error = gl.getShaderInfoLog(shader);
            const typeName = type === gl.VERTEX_SHADER ? 'vertex' : 'fragment';
            gl.deleteShader(shader);
            throw new Error(`${typeName} shader compile failed: ${error}`);
        }

        return shader;
    }

    use() {
        const gl = getGL();
        gl.useProgram(this.program);
    }

    getUniformLocation(name) {
        if (!(name in this.uniforms)) {
            const gl = getGL();
            this.uniforms[name] = gl.getUniformLocation(this.program, name);
        }
        return this.uniforms[name];
    }

    getAttributeLocation(name) {
        if (!(name in this.attributes)) {
            const gl = getGL();
            this.attributes[name] = gl.getAttribLocation(this.program, name);
        }
        return this.attributes[name];
    }

    setUniform(name, value) {
        const gl = getGL();
        const location = this.getUniformLocation(name);
        if (location === null) return;

        if (typeof value === 'number') {
            gl.uniform1f(location, value);
        } else if (value.length === 2) {
            gl.uniform2fv(location, value);
        } else if (value.length === 3) {
            gl.uniform3fv(location, value);
        } else if (value.length === 4) {
            gl.uniform4fv(location, value);
        } else if (value.length === 9) {
            gl.uniformMatrix3fv(location, false, value);
        } else if (value.length === 16) {
            gl.uniformMatrix4fv(location, false, value);
        }
    }

    setUniformInt(name, value) {
        const gl = getGL();
        const location = this.getUniformLocation(name);
        if (location !== null) {
            gl.uniform1i(location, value);
        }
    }
}

export async function loadShaderProgram(vertPath, fragPath) {
    const [vertSource, fragSource] = await Promise.all([
        fetch(vertPath).then(r => r.text()),
        fetch(fragPath).then(r => r.text())
    ]);
    return new ShaderProgram(vertSource, fragSource);
}
```

**Step 2: Create matcap vertex shader**

```glsl
#version 300 es

in vec3 aPosition;
in vec3 aNormal;

uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
uniform mat3 uNormalMatrix;

out vec3 vNormal;

void main() {
    vNormal = normalize(uNormalMatrix * aNormal);
    gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
}
```

**Step 3: Create matcap fragment shader**

```glsl
#version 300 es
precision highp float;

in vec3 vNormal;

uniform sampler2D uMatcap;

out vec4 fragColor;

void main() {
    vec3 normal = normalize(vNormal);
    vec2 matcapUV = normal.xy * 0.5 + 0.5;
    vec3 color = texture(uMatcap, matcapUV).rgb;
    fragColor = vec4(color, 1.0);
}
```

**Step 4: Test shader compilation in app.js**

```javascript
// src/app.js
import { initGL, clear } from './core/gl-context.js';
import { loadShaderProgram } from './core/shader.js';

console.log('WebGL Sculpt starting...');

const gl = initGL('glcanvas');

async function init() {
    try {
        const shader = await loadShaderProgram('shaders/matcap.vert', 'shaders/matcap.frag');
        console.log('Shader program compiled and linked successfully');
        clear();
    } catch (e) {
        console.error('Shader error:', e.message);
    }
}

init();
```

**Step 5: Test in browser**

Run local server and refresh. Expected: Console shows "Shader program compiled and linked successfully".

**Step 6: Commit**

```bash
mkdir -p shaders
git add src/core/shader.js shaders/matcap.vert shaders/matcap.frag src/app.js
git commit -m "feat: add shader module with matcap shaders"
```

---

## Task 4: Buffer Module

**Files:**
- Create: `src/core/buffer.js`

**Step 1: Create buffer.js**

```javascript
// src/core/buffer.js
// Vertex Buffer Object (VBO) and Vertex Array Object (VAO) management

import { getGL } from './gl-context.js';

export class VertexBuffer {
    constructor(data, usage = null) {
        const gl = getGL();
        usage = usage || gl.DYNAMIC_DRAW;

        this.buffer = gl.createBuffer();
        this.usage = usage;

        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    }

    bind() {
        const gl = getGL();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    }

    update(data, offset = 0) {
        const gl = getGL();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        if (offset === 0 && data.byteLength === this.byteLength) {
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
        } else {
            gl.bufferSubData(gl.ARRAY_BUFFER, offset, data);
        }
    }

    updatePartial(data, byteOffset) {
        const gl = getGL();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, byteOffset, data);
    }

    delete() {
        const gl = getGL();
        gl.deleteBuffer(this.buffer);
    }
}

export class IndexBuffer {
    constructor(data) {
        const gl = getGL();
        this.buffer = gl.createBuffer();
        this.count = data.length;

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW);
    }

    bind() {
        const gl = getGL();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffer);
    }

    delete() {
        const gl = getGL();
        gl.deleteBuffer(this.buffer);
    }
}

export class VertexArray {
    constructor() {
        const gl = getGL();
        this.vao = gl.createVertexArray();
    }

    bind() {
        const gl = getGL();
        gl.bindVertexArray(this.vao);
    }

    unbind() {
        const gl = getGL();
        gl.bindVertexArray(null);
    }

    addAttribute(buffer, location, size, type, normalized, stride, offset) {
        const gl = getGL();
        this.bind();
        buffer.bind();
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, type, normalized, stride, offset);
        this.unbind();
    }

    setIndexBuffer(indexBuffer) {
        const gl = getGL();
        this.bind();
        indexBuffer.bind();
        this.unbind();
        this.indexCount = indexBuffer.count;
    }

    delete() {
        const gl = getGL();
        gl.deleteVertexArray(this.vao);
    }
}
```

**Step 2: Commit**

```bash
git add src/core/buffer.js
git commit -m "feat: add buffer module for VBO/VAO management"
```

---

## Task 5: Texture Module

**Files:**
- Create: `src/core/texture.js`
- Create: `assets/matcap.png` (download or create a matcap texture)

**Step 1: Create texture.js**

```javascript
// src/core/texture.js
// Texture loading and management

import { getGL } from './gl-context.js';

export class Texture {
    constructor() {
        const gl = getGL();
        this.texture = gl.createTexture();
        this.loaded = false;
    }

    async loadFromURL(url) {
        const gl = getGL();

        return new Promise((resolve, reject) => {
            const image = new Image();
            image.crossOrigin = 'anonymous';

            image.onload = () => {
                gl.bindTexture(gl.TEXTURE_2D, this.texture);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

                // Set texture parameters
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

                this.loaded = true;
                resolve(this);
            };

            image.onerror = () => {
                reject(new Error(`Failed to load texture: ${url}`));
            };

            image.src = url;
        });
    }

    bind(unit = 0) {
        const gl = getGL();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
    }

    delete() {
        const gl = getGL();
        gl.deleteTexture(this.texture);
    }
}

export async function loadTexture(url) {
    const texture = new Texture();
    await texture.loadFromURL(url);
    return texture;
}
```

**Step 2: Create a simple matcap texture**

Create `assets/matcap.png` - a 256x256 PNG with a clay-like matcap. You can:
- Download from https://github.com/nidorx/matcaps (pick a clay/gray one)
- Or create a simple gradient sphere in any image editor

For testing, create a placeholder by encoding a base64 1x1 gray pixel or use a simple gradient.

**Step 3: Commit**

```bash
mkdir -p assets
git add src/core/texture.js
git commit -m "feat: add texture module for matcap loading"
```

---

## Task 6: Geometry Math Utilities

**Files:**
- Create: `src/math/geometry.js`

**Step 1: Create geometry.js**

```javascript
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
```

**Step 2: Commit**

```bash
mkdir -p src/math
git add src/math/geometry.js
git commit -m "feat: add geometry math utilities for raycasting"
```

---

## Task 7: Mesh Data Structure

**Files:**
- Create: `src/sculpting/mesh.js`

**Step 1: Create mesh.js with UV sphere generation**

```javascript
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
```

**Step 2: Commit**

```bash
mkdir -p src/sculpting
git add src/sculpting/mesh.js
git commit -m "feat: add mesh data structure with sphere generation"
```

---

## Task 8: Camera Module

**Files:**
- Create: `src/rendering/camera.js`

**Step 1: Create camera.js with orbit controls**

```javascript
// src/rendering/camera.js
// Orbit camera with mouse controls

import { mat4, vec3 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';
import { getCanvas } from '../core/gl-context.js';

export class OrbitCamera {
    constructor() {
        // Spherical coordinates
        this.radius = 3.0;
        this.theta = Math.PI / 4;  // Horizontal angle
        this.phi = Math.PI / 3;    // Vertical angle (from top)

        this.target = vec3.fromValues(0, 0, 0);
        this.up = vec3.fromValues(0, 1, 0);

        // Matrices
        this.viewMatrix = mat4.create();
        this.projectionMatrix = mat4.create();
        this.viewProjectionMatrix = mat4.create();

        // Limits
        this.minRadius = 1.0;
        this.maxRadius = 10.0;
        this.minPhi = 0.1;
        this.maxPhi = Math.PI - 0.1;

        // Mouse state
        this.isDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;

        // Dirty flag for optimization
        this.dirty = true;

        this.setupControls();
    }

    setupControls() {
        const canvas = getCanvas();

        canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0 && e.shiftKey) {
                // Shift+left click for orbit (left click alone is for sculpting)
                this.isDragging = true;
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
                e.preventDefault();
            } else if (e.button === 1) {
                // Middle click for orbit
                this.isDragging = true;
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
                e.preventDefault();
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            if (!this.isDragging) return;

            const deltaX = e.clientX - this.lastMouseX;
            const deltaY = e.clientY - this.lastMouseY;

            this.theta -= deltaX * 0.01;
            this.phi += deltaY * 0.01;

            // Clamp phi to prevent flipping
            this.phi = Math.max(this.minPhi, Math.min(this.maxPhi, this.phi));

            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
            this.dirty = true;
        });

        canvas.addEventListener('mouseup', () => {
            this.isDragging = false;
        });

        canvas.addEventListener('mouseleave', () => {
            this.isDragging = false;
        });

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            this.radius += e.deltaY * 0.005;
            this.radius = Math.max(this.minRadius, Math.min(this.maxRadius, this.radius));
            this.dirty = true;
        }, { passive: false });

        // Prevent context menu on right-click
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    getPosition(out) {
        // Convert spherical to Cartesian
        const sinPhi = Math.sin(this.phi);
        out[0] = this.target[0] + this.radius * sinPhi * Math.sin(this.theta);
        out[1] = this.target[1] + this.radius * Math.cos(this.phi);
        out[2] = this.target[2] + this.radius * sinPhi * Math.cos(this.theta);
        return out;
    }

    updateMatrices(aspectRatio) {
        const position = vec3.create();
        this.getPosition(position);

        mat4.lookAt(this.viewMatrix, position, this.target, this.up);
        mat4.perspective(this.projectionMatrix, Math.PI / 4, aspectRatio, 0.1, 100.0);
        mat4.multiply(this.viewProjectionMatrix, this.projectionMatrix, this.viewMatrix);

        this.dirty = false;
    }

    /**
     * Get ray from camera through screen point
     * @param {number} screenX - X in pixels
     * @param {number} screenY - Y in pixels
     * @param {number} canvasWidth - Canvas width in pixels
     * @param {number} canvasHeight - Canvas height in pixels
     * @returns {{ origin: vec3, direction: vec3 }}
     */
    screenToRay(screenX, screenY, canvasWidth, canvasHeight) {
        // Convert to normalized device coordinates (-1 to 1)
        const ndcX = (screenX / canvasWidth) * 2 - 1;
        const ndcY = 1 - (screenY / canvasHeight) * 2;

        // Create inverse matrices
        const invProjection = mat4.create();
        const invView = mat4.create();
        mat4.invert(invProjection, this.projectionMatrix);
        mat4.invert(invView, this.viewMatrix);

        // Unproject near and far points
        const nearPoint = vec3.fromValues(ndcX, ndcY, -1);
        const farPoint = vec3.fromValues(ndcX, ndcY, 1);

        // Transform through inverse projection
        const nearWorld = vec3.create();
        const farWorld = vec3.create();

        vec3.transformMat4(nearWorld, nearPoint, invProjection);
        vec3.transformMat4(farWorld, farPoint, invProjection);

        // Perspective divide for projection
        if (nearWorld[2] !== 0) {
            nearWorld[0] /= -nearWorld[2];
            nearWorld[1] /= -nearWorld[2];
            nearWorld[2] = -1;
        }
        if (farWorld[2] !== 0) {
            farWorld[0] /= -farWorld[2];
            farWorld[1] /= -farWorld[2];
            farWorld[2] = 1;
        }

        // Transform to world space
        vec3.transformMat4(nearWorld, nearWorld, invView);
        vec3.transformMat4(farWorld, farWorld, invView);

        // Calculate ray direction
        const direction = vec3.create();
        vec3.subtract(direction, farWorld, nearWorld);
        vec3.normalize(direction, direction);

        const origin = vec3.create();
        this.getPosition(origin);

        return { origin, direction };
    }
}
```

**Step 2: Commit**

```bash
mkdir -p src/rendering
git add src/rendering/camera.js
git commit -m "feat: add orbit camera with mouse controls"
```

---

## Task 9: Picker Module (Raycasting)

**Files:**
- Create: `src/sculpting/picker.js`

**Step 1: Create picker.js**

```javascript
// src/sculpting/picker.js
// Mouse-to-3D raycasting for sculpting

import { vec3 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';
import { rayTriangleIntersect } from '../math/geometry.js';

export class Picker {
    constructor(mesh, camera) {
        this.mesh = mesh;
        this.camera = camera;

        // Reusable vectors
        this.v0 = vec3.create();
        this.v1 = vec3.create();
        this.v2 = vec3.create();
    }

    /**
     * Cast ray from screen coordinates and find mesh intersection
     * @returns {{ point: vec3, triangleIndex: number, distance: number } | null}
     */
    pick(screenX, screenY, canvasWidth, canvasHeight) {
        const ray = this.camera.screenToRay(screenX, screenY, canvasWidth, canvasHeight);

        let closestHit = null;
        let closestDist = Infinity;

        // Test all triangles (brute force - fine for ~5k verts)
        for (let t = 0; t < this.mesh.triangleCount; t++) {
            this.mesh.getTriangleVertices(t, this.v0, this.v1, this.v2);

            const dist = rayTriangleIntersect(ray.origin, ray.direction, this.v0, this.v1, this.v2);

            if (dist !== null && dist < closestDist) {
                closestDist = dist;

                const point = vec3.create();
                vec3.scaleAndAdd(point, ray.origin, ray.direction, dist);

                closestHit = {
                    point,
                    triangleIndex: t,
                    distance: dist
                };
            }
        }

        return closestHit;
    }
}
```

**Step 2: Commit**

```bash
git add src/sculpting/picker.js
git commit -m "feat: add picker module for mouse raycasting"
```

---

## Task 10: Brush System

**Files:**
- Create: `src/sculpting/brush.js`

**Step 1: Create brush.js with all four brushes**

```javascript
// src/sculpting/brush.js
// Brush implementations for sculpting

import { vec3 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';
import { smoothFalloff } from '../math/geometry.js';

export class Brush {
    constructor(mesh) {
        this.mesh = mesh;
        this.radius = 0.15;
        this.strength = 0.5;
    }

    /**
     * Apply brush at world position
     * @param {vec3} center - World position to apply brush
     * @param {vec3} direction - Stroke direction (for grab brush)
     * @returns {number[]} Array of affected vertex indices
     */
    apply(center, direction) {
        throw new Error('Subclass must implement apply()');
    }
}

export class GrabBrush extends Brush {
    apply(center, direction) {
        const affected = this.mesh.getVerticesInRadius(center, this.radius);
        const v = vec3.create();
        const offset = vec3.create();

        for (const { index, distance } of affected) {
            const falloff = smoothFalloff(distance, this.radius);
            vec3.scale(offset, direction, falloff * this.strength);
            this.mesh.displaceVertex(index, offset);
        }

        return affected.map(a => a.index);
    }
}

export class SmoothBrush extends Brush {
    apply(center) {
        const affected = this.mesh.getVerticesInRadius(center, this.radius);
        if (affected.length === 0) return [];

        // Calculate average position of affected vertices
        const avg = vec3.create();
        const v = vec3.create();

        for (const { index } of affected) {
            this.mesh.getVertex(index, v);
            vec3.add(avg, avg, v);
        }
        vec3.scale(avg, avg, 1 / affected.length);

        // Move each vertex toward average
        const offset = vec3.create();
        for (const { index, distance } of affected) {
            this.mesh.getVertex(index, v);
            const falloff = smoothFalloff(distance, this.radius);

            vec3.subtract(offset, avg, v);
            vec3.scale(offset, offset, falloff * this.strength * 0.5);
            this.mesh.displaceVertex(index, offset);
        }

        return affected.map(a => a.index);
    }
}

export class InflateBrush extends Brush {
    apply(center) {
        const affected = this.mesh.getVerticesInRadius(center, this.radius);
        const normal = vec3.create();
        const offset = vec3.create();

        for (const { index, distance } of affected) {
            this.mesh.getNormal(index, normal);
            const falloff = smoothFalloff(distance, this.radius);

            vec3.scale(offset, normal, falloff * this.strength * 0.1);
            this.mesh.displaceVertex(index, offset);
        }

        return affected.map(a => a.index);
    }
}

export class FlattenBrush extends Brush {
    apply(center) {
        const affected = this.mesh.getVerticesInRadius(center, this.radius);
        if (affected.length === 0) return [];

        // Calculate average plane from affected vertices
        const avgPos = vec3.create();
        const avgNormal = vec3.create();
        const v = vec3.create();
        const n = vec3.create();

        for (const { index } of affected) {
            this.mesh.getVertex(index, v);
            this.mesh.getNormal(index, n);
            vec3.add(avgPos, avgPos, v);
            vec3.add(avgNormal, avgNormal, n);
        }
        vec3.scale(avgPos, avgPos, 1 / affected.length);
        vec3.normalize(avgNormal, avgNormal);

        // Project vertices onto plane
        const offset = vec3.create();
        for (const { index, distance } of affected) {
            this.mesh.getVertex(index, v);
            const falloff = smoothFalloff(distance, this.radius);

            // Distance from vertex to plane
            vec3.subtract(offset, v, avgPos);
            const distToPlane = vec3.dot(offset, avgNormal);

            // Move vertex toward plane
            vec3.scale(offset, avgNormal, -distToPlane * falloff * this.strength);
            this.mesh.displaceVertex(index, offset);
        }

        return affected.map(a => a.index);
    }
}

export function createBrush(type, mesh) {
    switch (type) {
        case 'grab': return new GrabBrush(mesh);
        case 'smooth': return new SmoothBrush(mesh);
        case 'inflate': return new InflateBrush(mesh);
        case 'flatten': return new FlattenBrush(mesh);
        default: throw new Error(`Unknown brush type: ${type}`);
    }
}
```

**Step 2: Commit**

```bash
git add src/sculpting/brush.js
git commit -m "feat: add brush system with grab, smooth, inflate, flatten"
```

---

## Task 11: Renderer Module

**Files:**
- Create: `src/rendering/renderer.js`

**Step 1: Create renderer.js**

```javascript
// src/rendering/renderer.js
// Main render loop and draw calls

import { mat3, mat4 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';
import { getGL, getCanvas, clear } from '../core/gl-context.js';
import { VertexBuffer, IndexBuffer, VertexArray } from '../core/buffer.js';

export class Renderer {
    constructor(shader, mesh, camera, matcapTexture) {
        this.shader = shader;
        this.mesh = mesh;
        this.camera = camera;
        this.matcapTexture = matcapTexture;

        this.modelMatrix = mat4.create();
        this.modelViewMatrix = mat4.create();
        this.normalMatrix = mat3.create();

        this.dirty = true;

        this.setupBuffers();
    }

    setupBuffers() {
        const gl = getGL();

        // Create buffers
        this.positionBuffer = new VertexBuffer(this.mesh.positions);
        this.normalBuffer = new VertexBuffer(this.mesh.normals);
        this.indexBuffer = new IndexBuffer(this.mesh.indices);

        // Create VAO
        this.vao = new VertexArray();

        // Get attribute locations
        const posLoc = this.shader.getAttributeLocation('aPosition');
        const normLoc = this.shader.getAttributeLocation('aNormal');

        // Setup VAO
        this.vao.addAttribute(this.positionBuffer, posLoc, 3, gl.FLOAT, false, 0, 0);
        this.vao.addAttribute(this.normalBuffer, normLoc, 3, gl.FLOAT, false, 0, 0);
        this.vao.setIndexBuffer(this.indexBuffer);
    }

    updateMeshBuffers() {
        this.positionBuffer.update(this.mesh.positions);
        this.normalBuffer.update(this.mesh.normals);
        this.dirty = true;
    }

    render() {
        const gl = getGL();
        const canvas = getCanvas();

        // Update camera if needed
        const aspectRatio = canvas.width / canvas.height;
        this.camera.updateMatrices(aspectRatio);

        clear();

        this.shader.use();

        // Calculate matrices
        mat4.multiply(this.modelViewMatrix, this.camera.viewMatrix, this.modelMatrix);

        // Normal matrix is inverse transpose of upper-left 3x3 of modelView
        mat3.normalFromMat4(this.normalMatrix, this.modelViewMatrix);

        // Set uniforms
        this.shader.setUniform('uModelViewMatrix', this.modelViewMatrix);
        this.shader.setUniform('uProjectionMatrix', this.camera.projectionMatrix);
        this.shader.setUniform('uNormalMatrix', this.normalMatrix);

        // Bind matcap texture
        this.matcapTexture.bind(0);
        this.shader.setUniformInt('uMatcap', 0);

        // Draw
        this.vao.bind();
        gl.drawElements(gl.TRIANGLES, this.mesh.indices.length, gl.UNSIGNED_INT, 0);
        this.vao.unbind();

        this.dirty = false;
    }

    markDirty() {
        this.dirty = true;
    }

    needsRender() {
        return this.dirty || this.camera.dirty;
    }
}
```

**Step 2: Commit**

```bash
git add src/rendering/renderer.js
git commit -m "feat: add renderer module with matcap shading"
```

---

## Task 12: UI Toolbar Module

**Files:**
- Create: `src/ui/toolbar.js`

**Step 1: Create toolbar.js**

```javascript
// src/ui/toolbar.js
// UI event handling for brush selection and parameters

export class Toolbar {
    constructor() {
        this.currentBrush = 'grab';
        this.radius = 0.15;
        this.strength = 0.5;

        this.onBrushChange = null;
        this.onRadiusChange = null;
        this.onStrengthChange = null;
        this.onExport = null;

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Brush buttons
        const brushButtons = document.querySelectorAll('.brush-btn[data-brush]');
        brushButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.selectBrush(btn.dataset.brush);
            });
        });

        // Export button
        const exportBtn = document.getElementById('export-btn');
        exportBtn.addEventListener('click', () => {
            if (this.onExport) this.onExport();
        });

        // Radius slider
        const radiusSlider = document.getElementById('radius-slider');
        radiusSlider.addEventListener('input', (e) => {
            this.radius = parseFloat(e.target.value);
            if (this.onRadiusChange) this.onRadiusChange(this.radius);
        });

        // Strength slider
        const strengthSlider = document.getElementById('strength-slider');
        strengthSlider.addEventListener('input', (e) => {
            this.strength = parseFloat(e.target.value);
            if (this.onStrengthChange) this.onStrengthChange(this.strength);
        });
    }

    selectBrush(brushType) {
        this.currentBrush = brushType;

        // Update button states
        const buttons = document.querySelectorAll('.brush-btn[data-brush]');
        buttons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.brush === brushType);
        });

        if (this.onBrushChange) this.onBrushChange(brushType);
    }
}
```

**Step 2: Commit**

```bash
mkdir -p src/ui
git add src/ui/toolbar.js
git commit -m "feat: add toolbar UI module"
```

---

## Task 13: OBJ Export

**Files:**
- Create: `src/export/obj.js`

**Step 1: Create obj.js**

```javascript
// src/export/obj.js
// Export mesh to OBJ format

export function exportOBJ(mesh) {
    const lines = ['# Exported from WebGL Sculpt'];

    // Vertices
    for (let i = 0; i < mesh.vertexCount; i++) {
        const x = mesh.positions[i * 3].toFixed(6);
        const y = mesh.positions[i * 3 + 1].toFixed(6);
        const z = mesh.positions[i * 3 + 2].toFixed(6);
        lines.push(`v ${x} ${y} ${z}`);
    }

    // Normals
    for (let i = 0; i < mesh.vertexCount; i++) {
        const nx = mesh.normals[i * 3].toFixed(6);
        const ny = mesh.normals[i * 3 + 1].toFixed(6);
        const nz = mesh.normals[i * 3 + 2].toFixed(6);
        lines.push(`vn ${nx} ${ny} ${nz}`);
    }

    // Faces (OBJ indices are 1-based)
    for (let t = 0; t < mesh.triangleCount; t++) {
        const i0 = mesh.indices[t * 3] + 1;
        const i1 = mesh.indices[t * 3 + 1] + 1;
        const i2 = mesh.indices[t * 3 + 2] + 1;
        lines.push(`f ${i0}//${i0} ${i1}//${i1} ${i2}//${i2}`);
    }

    return lines.join('\n');
}

export function downloadOBJ(mesh, filename = 'sculpture.obj') {
    const objContent = exportOBJ(mesh);
    const blob = new Blob([objContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();

    URL.revokeObjectURL(url);
}
```

**Step 2: Commit**

```bash
mkdir -p src/export
git add src/export/obj.js
git commit -m "feat: add OBJ export functionality"
```

---

## Task 14: Wire Everything Together in app.js

**Files:**
- Modify: `src/app.js`

**Step 1: Update app.js with full application**

```javascript
// src/app.js
// Main entry point - wires all components together

import { initGL, getCanvas, resizeCanvas } from './core/gl-context.js';
import { loadShaderProgram } from './core/shader.js';
import { loadTexture } from './core/texture.js';
import { createSphere } from './sculpting/mesh.js';
import { OrbitCamera } from './rendering/camera.js';
import { Renderer } from './rendering/renderer.js';
import { Picker } from './sculpting/picker.js';
import { createBrush } from './sculpting/brush.js';
import { Toolbar } from './ui/toolbar.js';
import { downloadOBJ } from './export/obj.js';
import { vec3 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';

async function init() {
    console.log('WebGL Sculpt starting...');

    // Initialize WebGL
    const gl = initGL('glcanvas');
    const canvas = getCanvas();

    // Load shader and texture
    const [shader, matcapTexture] = await Promise.all([
        loadShaderProgram('shaders/matcap.vert', 'shaders/matcap.frag'),
        loadTexture('assets/matcap.png')
    ]);

    // Create mesh (UV sphere with ~5000 vertices)
    const mesh = createSphere(1.0, 64, 32);
    console.log(`Created sphere with ${mesh.vertexCount} vertices, ${mesh.triangleCount} triangles`);

    // Create camera and renderer
    const camera = new OrbitCamera();
    const renderer = new Renderer(shader, mesh, camera, matcapTexture);

    // Create picker and brush
    const picker = new Picker(mesh, camera);
    let currentBrush = createBrush('grab', mesh);

    // Setup toolbar
    const toolbar = new Toolbar();

    toolbar.onBrushChange = (brushType) => {
        currentBrush = createBrush(brushType, mesh);
        currentBrush.radius = toolbar.radius;
        currentBrush.strength = toolbar.strength;
        console.log(`Switched to ${brushType} brush`);
    };

    toolbar.onRadiusChange = (radius) => {
        currentBrush.radius = radius;
    };

    toolbar.onStrengthChange = (strength) => {
        currentBrush.strength = strength;
    };

    toolbar.onExport = () => {
        downloadOBJ(mesh);
        console.log('Exported OBJ file');
    };

    // Sculpting state
    let isSculpting = false;
    let lastHitPoint = null;

    // Mouse handlers for sculpting
    canvas.addEventListener('mousedown', (e) => {
        if (e.button === 0 && !e.shiftKey) {
            isSculpting = true;
            lastHitPoint = null;
            handleSculpt(e);
        }
    });

    canvas.addEventListener('mousemove', (e) => {
        if (isSculpting) {
            handleSculpt(e);
        }
    });

    canvas.addEventListener('mouseup', () => {
        isSculpting = false;
        lastHitPoint = null;
    });

    canvas.addEventListener('mouseleave', () => {
        isSculpting = false;
        lastHitPoint = null;
    });

    function handleSculpt(e) {
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) * window.devicePixelRatio;
        const y = (e.clientY - rect.top) * window.devicePixelRatio;

        const hit = picker.pick(x, y, canvas.width, canvas.height);
        if (!hit) return;

        // Calculate stroke direction for grab brush
        let direction = vec3.fromValues(0, 0, 0);
        if (lastHitPoint && toolbar.currentBrush === 'grab') {
            vec3.subtract(direction, hit.point, lastHitPoint);
        }

        // Apply brush
        const affectedVertices = currentBrush.apply(hit.point, direction);

        if (affectedVertices.length > 0) {
            // Recalculate normals for affected area
            mesh.recalculateNormals(affectedVertices);

            // Update GPU buffers
            renderer.updateMeshBuffers();
        }

        lastHitPoint = vec3.clone(hit.point);
    }

    // Render loop
    function render() {
        if (renderer.needsRender()) {
            renderer.render();
        }
        requestAnimationFrame(render);
    }

    // Handle window resize
    window.addEventListener('resize', () => {
        resizeCanvas();
        renderer.markDirty();
    });

    // Start
    console.log('WebGL Sculpt ready!');
    console.log('Controls:');
    console.log('  - Left click + drag: Sculpt');
    console.log('  - Shift + left click drag: Orbit camera');
    console.log('  - Middle click drag: Orbit camera');
    console.log('  - Scroll: Zoom');

    render();
}

init().catch(err => {
    console.error('Initialization failed:', err);
    alert('Failed to initialize: ' + err.message);
});
```

**Step 2: Test in browser**

Run local server and open in browser. Expected:
- See a sphere with matcap shading
- Can orbit with Shift+drag or middle mouse
- Can zoom with scroll wheel
- Can sculpt with left click drag
- Brushes switch when clicking toolbar buttons
- Export downloads an OBJ file

**Step 3: Commit**

```bash
git add src/app.js
git commit -m "feat: wire all components together in main app"
```

---

## Task 15: Add Matcap Asset

**Files:**
- Create: `assets/matcap.png`

**Step 1: Create or download matcap texture**

Option A: Download a matcap from https://github.com/nidorx/matcaps (e.g., a clay or gray one).

Option B: Create a simple one programmatically. Add this to a temporary HTML file and save the generated image:

```html
<canvas id="mc" width="256" height="256"></canvas>
<script>
const canvas = document.getElementById('mc');
const ctx = canvas.getContext('2d');
const size = 256;
const cx = size / 2;
const cy = size / 2;
const r = size / 2 - 10;

// Create radial gradient for sphere
const gradient = ctx.createRadialGradient(cx - r/3, cy - r/3, 0, cx, cy, r);
gradient.addColorStop(0, '#f0e6d8');  // Highlight
gradient.addColorStop(0.5, '#c4a882'); // Mid
gradient.addColorStop(1, '#6b5344');   // Shadow

ctx.fillStyle = '#3a3a3a';
ctx.fillRect(0, 0, size, size);

ctx.beginPath();
ctx.arc(cx, cy, r, 0, Math.PI * 2);
ctx.fillStyle = gradient;
ctx.fill();

// Download
const link = document.createElement('a');
link.download = 'matcap.png';
link.href = canvas.toDataURL();
link.click();
</script>
```

**Step 2: Commit**

```bash
git add assets/matcap.png
git commit -m "feat: add matcap texture asset"
```

---

## Task 16: Final Testing and Polish

**Step 1: Run full test**

1. Start local server: `npx serve .` or use VS Code Live Server
2. Open browser to localhost
3. Verify all features:
   - [ ] Sphere renders with matcap shading
   - [ ] Orbit camera works (Shift+drag or middle mouse)
   - [ ] Zoom works (scroll wheel)
   - [ ] Grab brush pulls geometry
   - [ ] Smooth brush smooths bumps
   - [ ] Inflate brush puffs outward
   - [ ] Flatten brush creates flat areas
   - [ ] Radius slider adjusts brush size
   - [ ] Strength slider adjusts brush intensity
   - [ ] Export downloads valid OBJ file

**Step 2: Fix any issues found**

**Step 3: Final commit**

```bash
git add -A
git commit -m "feat: complete WebGL sculpting tool implementation"
```

---

## Summary

| Task | Description |
|------|-------------|
| 1 | Project setup, HTML shell |
| 2 | GL context module |
| 3 | Shader module + matcap shaders |
| 4 | Buffer module (VBO/VAO) |
| 5 | Texture module |
| 6 | Geometry math utilities |
| 7 | Mesh data structure |
| 8 | Orbit camera |
| 9 | Picker (raycasting) |
| 10 | Brush system (4 brushes) |
| 11 | Renderer module |
| 12 | Toolbar UI |
| 13 | OBJ export |
| 14 | Wire everything in app.js |
| 15 | Matcap asset |
| 16 | Final testing |

**Total: 16 tasks**
