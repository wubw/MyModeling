// src/export/obj.js
// Export mesh/scene to OBJ format

import { vec3, mat3 } from 'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm';

/**
 * Export a single mesh to OBJ format
 */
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

/**
 * Export all models in a scene to OBJ format
 * Applies transforms to vertices so exported geometry is in world space
 */
export function exportSceneOBJ(scene) {
    const lines = ['# Exported from WebGL Sculpt'];
    lines.push(`# Models: ${scene.models.length}`);
    lines.push('');

    let vertexOffset = 0;
    let normalOffset = 0;

    const v = vec3.create();
    const n = vec3.create();

    for (const model of scene.models) {
        // Ensure model matrix is up to date
        if (model.dirty) {
            model.updateMatrix();
        }

        const mesh = model.mesh;

        // Object group
        lines.push(`o ${model.name}`);

        // Compute normal matrix (inverse transpose of model matrix upper 3x3)
        const normalMatrix = mat3.create();
        mat3.normalFromMat4(normalMatrix, model.modelMatrix);

        // Vertices - transform by model matrix
        for (let i = 0; i < mesh.vertexCount; i++) {
            mesh.getVertex(i, v);
            vec3.transformMat4(v, v, model.modelMatrix);

            const x = v[0].toFixed(6);
            const y = v[1].toFixed(6);
            const z = v[2].toFixed(6);
            lines.push(`v ${x} ${y} ${z}`);
        }

        // Normals - transform by normal matrix
        for (let i = 0; i < mesh.vertexCount; i++) {
            mesh.getNormal(i, n);
            vec3.transformMat3(n, n, normalMatrix);
            vec3.normalize(n, n);

            const nx = n[0].toFixed(6);
            const ny = n[1].toFixed(6);
            const nz = n[2].toFixed(6);
            lines.push(`vn ${nx} ${ny} ${nz}`);
        }

        // Faces (OBJ indices are 1-based, offset by previous models)
        for (let t = 0; t < mesh.triangleCount; t++) {
            const i0 = mesh.indices[t * 3] + 1 + vertexOffset;
            const i1 = mesh.indices[t * 3 + 1] + 1 + vertexOffset;
            const i2 = mesh.indices[t * 3 + 2] + 1 + vertexOffset;

            const n0 = mesh.indices[t * 3] + 1 + normalOffset;
            const n1 = mesh.indices[t * 3 + 1] + 1 + normalOffset;
            const n2 = mesh.indices[t * 3 + 2] + 1 + normalOffset;

            lines.push(`f ${i0}//${n0} ${i1}//${n1} ${i2}//${n2}`);
        }

        lines.push('');

        // Update offsets for next model
        vertexOffset += mesh.vertexCount;
        normalOffset += mesh.vertexCount;
    }

    return lines.join('\n');
}

/**
 * Download a single mesh as OBJ
 */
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

/**
 * Download entire scene as OBJ (all models)
 */
export function downloadSceneOBJ(scene, filename = 'scene.obj') {
    const objContent = exportSceneOBJ(scene);
    const blob = new Blob([objContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();

    URL.revokeObjectURL(url);
}
