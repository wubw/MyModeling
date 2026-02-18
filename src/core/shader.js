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
