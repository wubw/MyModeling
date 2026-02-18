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
    camera.setupControls();  // Initialize camera mouse controls

    // Update camera matrices before creating renderer/picker
    const aspectRatio = canvas.width / canvas.height;
    camera.updateMatrices(aspectRatio);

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
        if (!hit) {
            console.log('No hit at', x, y);
            return;
        }
        console.log('Hit at', hit.point);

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

    // Render loop - always render for now
    function render() {
        renderer.render();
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
    console.log('  - Right click + drag: Orbit camera');
    console.log('  - Scroll: Zoom');

    // Force initial render
    renderer.markDirty();
    render();
}

init().catch(err => {
    console.error('Initialization failed:', err);
    alert('Failed to initialize: ' + err.message);
});
