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
        if (offset === 0) {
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
