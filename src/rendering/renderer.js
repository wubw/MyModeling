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
