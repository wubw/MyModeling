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
