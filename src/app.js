// src/app.js
// Main entry point - wires all components together

import { initGL, getCanvas, resizeCanvas } from './core/gl-context.js';
import { loadShaderProgram } from './core/shader.js';
import { loadTexture } from './core/texture.js';
import { OrbitCamera } from './rendering/camera.js';
import { Renderer } from './rendering/renderer.js';
import { Scene } from './scene/scene.js';
import { Model } from './scene/model.js';
import { createBrush } from './sculpting/brush.js';
import { Toolbar, ModelList } from './ui/toolbar.js';
import { downloadSceneOBJ } from './export/obj.js';
import { loadOBJFromFile } from './loaders/obj-loader.js';
import * as Primitives from './sculpting/primitives.js';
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

    // Create scene
    const scene = new Scene();

    // Create camera
    const camera = new OrbitCamera();
    camera.setupControls();
    const aspectRatio = canvas.width / canvas.height;
    camera.updateMatrices(aspectRatio);

    // Create renderer
    const renderer = new Renderer(shader, camera, matcapTexture);

    // Create default sphere
    const defaultMesh = Primitives.createSphere(1, 32, 16);
    const defaultModel = new Model(defaultMesh, 'Sphere');
    scene.addModel(defaultModel);
    scene.selectModel(defaultModel);

    // Current brush
    let currentBrush = createBrush('grab', null);

    // Setup UI
    const toolbar = new Toolbar();
    const modelList = new ModelList();

    // Update model list
    function updateModelList() {
        modelList.update(scene.models, scene.selectedModel);
    }

    scene.onSelectionChange = (model) => {
        updateModelList();
        toolbar.updateTransformPanel(model);
        if (model) {
            currentBrush.mesh = model.mesh;
        }
    };

    scene.onModelsChange = () => {
        updateModelList();
    };

    modelList.onSelect = (model) => {
        scene.selectModel(model);
    };

    // Initial UI update
    updateModelList();
    toolbar.updateTransformPanel(scene.selectedModel);
    if (scene.selectedModel) {
        currentBrush.mesh = scene.selectedModel.mesh;
    }

    // Toolbar callbacks
    toolbar.onBrushChange = (brushType) => {
        const mesh = scene.selectedModel ? scene.selectedModel.mesh : null;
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
        if (scene.models.length > 0) {
            downloadSceneOBJ(scene, 'scene.obj');
            console.log(`Exported ${scene.models.length} model(s) to OBJ file`);
        } else {
            alert('No models to export');
        }
    };

    toolbar.onLoadOBJ = async (file) => {
        try {
            const mesh = await loadOBJFromFile(file);
            const name = file.name.replace('.obj', '');
            const model = new Model(mesh, name);
            scene.addModel(model);
            scene.selectModel(model);
            console.log(`Loaded ${name} with ${mesh.vertexCount} vertices`);
        } catch (e) {
            console.error('Failed to load OBJ:', e);
            alert('Failed to load OBJ file: ' + e.message);
        }
    };

    toolbar.onAddPrimitive = (type) => {
        let mesh;
        let name;

        switch (type) {
            case 'sphere':
                mesh = Primitives.createSphere(1, 32, 16);
                name = 'Sphere';
                break;
            case 'cube':
                mesh = Primitives.createCube(1.5);
                name = 'Cube';
                break;
            case 'cylinder':
                mesh = Primitives.createCylinder(0.5, 2, 32);
                name = 'Cylinder';
                break;
            case 'cone':
                mesh = Primitives.createCone(0.5, 2, 32);
                name = 'Cone';
                break;
            case 'torus':
                mesh = Primitives.createTorus(0.7, 0.3, 32, 16);
                name = 'Torus';
                break;
            case 'plane':
                mesh = Primitives.createPlane(2, 2, 10, 10);
                name = 'Plane';
                break;
            default:
                return;
        }

        // Offset new model slightly to avoid overlap
        const model = new Model(mesh, name);
        model.setPosition(
            (Math.random() - 0.5) * 2,
            0,
            (Math.random() - 0.5) * 2
        );

        scene.addModel(model);
        scene.selectModel(model);
        console.log(`Added ${name}`);
    };

    toolbar.onDelete = () => {
        if (scene.selectedModel) {
            renderer.removeModelBuffers(scene.selectedModel);
            scene.removeSelectedModel();
        }
    };

    toolbar.onDuplicate = () => {
        if (scene.selectedModel) {
            const clone = scene.selectedModel.clone();
            clone.translate(0.5, 0, 0.5);
            scene.addModel(clone);
            scene.selectModel(clone);
        }
    };

    toolbar.onTransformChange = (transform) => {
        if (!scene.selectedModel) return;

        scene.selectedModel.setPosition(transform.posX, transform.posY, transform.posZ);
        scene.selectedModel.setRotation(0, transform.rotY, 0);
        scene.selectedModel.setScale(transform.scale);
        renderer.markDirty();
    };

    // Sculpting state
    let isSculpting = false;
    let lastHitPoint = null;

    // Mouse handlers for sculpting and selection
    canvas.addEventListener('mousedown', (e) => {
        if (e.button === 0 && !e.shiftKey) {
            // Left click - check for selection or start sculpting
            const rect = canvas.getBoundingClientRect();
            const x = (e.clientX - rect.left) * window.devicePixelRatio;
            const y = (e.clientY - rect.top) * window.devicePixelRatio;

            const ray = camera.screenToRay(x, y, canvas.width, canvas.height);
            const hit = scene.pick(ray, camera);

            if (hit) {
                // Select the hit model
                if (hit.model !== scene.selectedModel) {
                    scene.selectModel(hit.model);
                    currentBrush.mesh = hit.model.mesh;
                }
                // Start sculpting
                isSculpting = true;
                lastHitPoint = null;
                handleSculpt(e);
            } else {
                // Clicked empty space - deselect
                // scene.selectModel(null);
            }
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
        if (!scene.selectedModel) return;

        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) * window.devicePixelRatio;
        const y = (e.clientY - rect.top) * window.devicePixelRatio;

        const ray = camera.screenToRay(x, y, canvas.width, canvas.height);
        const hit = scene.pickForSculpting(ray, scene.selectedModel);

        if (!hit) {
            return;
        }

        // Calculate stroke direction for grab brush (in local space)
        let direction = vec3.fromValues(0, 0, 0);
        if (lastHitPoint && toolbar.currentBrush === 'grab') {
            vec3.subtract(direction, hit.pointLocal, lastHitPoint);
        }

        // Apply brush in local space
        currentBrush.mesh = scene.selectedModel.mesh;
        const affectedVertices = currentBrush.apply(hit.pointLocal, direction);

        if (affectedVertices.length > 0) {
            scene.selectedModel.mesh.recalculateNormals(affectedVertices);
            renderer.updateModelBuffers(scene.selectedModel);
        }

        lastHitPoint = vec3.clone(hit.pointLocal);
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT') return;

        switch (e.key) {
            case 'Delete':
            case 'Backspace':
                toolbar.onDelete();
                break;
            case 'd':
                if (e.ctrlKey) {
                    e.preventDefault();
                    toolbar.onDuplicate();
                }
                break;
            case '1':
                toolbar.selectBrush('grab');
                break;
            case '2':
                toolbar.selectBrush('smooth');
                break;
            case '3':
                toolbar.selectBrush('inflate');
                break;
            case '4':
                toolbar.selectBrush('flatten');
                break;
        }
    });

    // Render loop
    function render() {
        renderer.render(scene);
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
    console.log('  - Left click: Select model');
    console.log('  - Left click + drag on model: Sculpt');
    console.log('  - Right click + drag: Orbit camera');
    console.log('  - Scroll: Zoom');
    console.log('  - Delete/Backspace: Delete selected model');
    console.log('  - Ctrl+D: Duplicate selected model');
    console.log('  - 1-4: Switch brush');

    render();
}

init().catch(err => {
    console.error('Initialization failed:', err);
    alert('Failed to initialize: ' + err.message);
});
