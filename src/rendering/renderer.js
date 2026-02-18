// src/rendering/renderer.js
// Main render loop and draw calls - supports multiple models

import { mat3, mat4 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';
import { getGL, getCanvas, clear } from '../core/gl-context.js';
import { VertexBuffer, IndexBuffer, VertexArray } from '../core/buffer.js';

export class Renderer {
    constructor(shader, camera, matcapTexture) {
        this.shader = shader;
        this.camera = camera;
        this.matcapTexture = matcapTexture;

        this.modelViewMatrix = mat4.create();
        this.normalMatrix = mat3.create();

        // Cache of GPU resources per model
        this.modelBuffers = new Map();

        this.dirty = true;
    }

    /**
     * Get or create GPU buffers for a model
     */
    getModelBuffers(model) {
        if (this.modelBuffers.has(model.id)) {
            return this.modelBuffers.get(model.id);
        }

        const gl = getGL();
        const mesh = model.mesh;

        const positionBuffer = new VertexBuffer(mesh.positions);
        const normalBuffer = new VertexBuffer(mesh.normals);
        const indexBuffer = new IndexBuffer(mesh.indices);

        const vao = new VertexArray();
        const posLoc = this.shader.getAttributeLocation('aPosition');
        const normLoc = this.shader.getAttributeLocation('aNormal');

        vao.addAttribute(positionBuffer, posLoc, 3, gl.FLOAT, false, 0, 0);
        vao.addAttribute(normalBuffer, normLoc, 3, gl.FLOAT, false, 0, 0);
        vao.setIndexBuffer(indexBuffer);

        const buffers = {
            positionBuffer,
            normalBuffer,
            indexBuffer,
            vao,
            indexCount: mesh.indices.length
        };

        this.modelBuffers.set(model.id, buffers);
        return buffers;
    }

    /**
     * Update GPU buffers for a model after sculpting
     */
    updateModelBuffers(model) {
        const buffers = this.modelBuffers.get(model.id);
        if (buffers) {
            buffers.positionBuffer.update(model.mesh.positions);
            buffers.normalBuffer.update(model.mesh.normals);
        }
        this.dirty = true;
    }

    /**
     * Remove GPU buffers for a model
     */
    removeModelBuffers(model) {
        const buffers = this.modelBuffers.get(model.id);
        if (buffers) {
            buffers.positionBuffer.delete();
            buffers.normalBuffer.delete();
            buffers.indexBuffer.delete();
            buffers.vao.delete();
            this.modelBuffers.delete(model.id);
        }
    }

    /**
     * Render all models in the scene
     */
    render(scene) {
        const gl = getGL();
        const canvas = getCanvas();

        // Update camera
        const aspectRatio = canvas.width / canvas.height;
        this.camera.updateMatrices(aspectRatio);

        clear();

        this.shader.use();

        // Bind matcap texture
        this.matcapTexture.bind(0);
        this.shader.setUniformInt('uMatcap', 0);

        // Set projection matrix (same for all models)
        this.shader.setUniform('uProjectionMatrix', this.camera.projectionMatrix);

        // Render each model
        for (const model of scene.models) {
            if (model.dirty) {
                model.updateMatrix();
            }

            // Get or create buffers
            const buffers = this.getModelBuffers(model);

            // Calculate model-view matrix
            mat4.multiply(this.modelViewMatrix, this.camera.viewMatrix, model.modelMatrix);

            // Normal matrix
            mat3.normalFromMat4(this.normalMatrix, this.modelViewMatrix);

            // Set uniforms
            this.shader.setUniform('uModelViewMatrix', this.modelViewMatrix);
            this.shader.setUniform('uNormalMatrix', this.normalMatrix);

            // Draw
            buffers.vao.bind();
            gl.drawElements(gl.TRIANGLES, buffers.indexCount, gl.UNSIGNED_INT, 0);
            buffers.vao.unbind();

            // Draw selection highlight
            if (model.selected) {
                this.drawSelectionHighlight(model, buffers);
            }
        }

        this.dirty = false;
    }

    /**
     * Draw selection highlight (wireframe overlay)
     */
    drawSelectionHighlight(model, buffers) {
        const gl = getGL();

        // Draw wireframe on top using polygon offset
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(-1, -1);

        // We'd need a separate shader for wireframe, for now just skip
        // Could implement with gl.LINE mode but WebGL2 has limitations

        gl.disable(gl.POLYGON_OFFSET_FILL);
    }

    markDirty() {
        this.dirty = true;
    }

    needsRender() {
        return this.dirty || this.camera.dirty;
    }
}
