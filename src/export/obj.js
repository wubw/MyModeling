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
