// src/ui/toolbar.js
// UI event handling for all toolbar interactions

export class Toolbar {
    constructor() {
        this.currentBrush = 'grab';
        this.radius = 0.15;
        this.strength = 0.5;

        // Callbacks
        this.onBrushChange = null;
        this.onRadiusChange = null;
        this.onStrengthChange = null;
        this.onExport = null;
        this.onLoadOBJ = null;
        this.onAddPrimitive = null;
        this.onDelete = null;
        this.onDuplicate = null;
        this.onTransformChange = null;

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Brush buttons
        const brushButtons = document.querySelectorAll('.brush-btn');
        brushButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.selectBrush(btn.dataset.brush);
            });
        });

        // Primitive buttons
        const primitiveButtons = document.querySelectorAll('[data-primitive]');
        primitiveButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                if (this.onAddPrimitive) {
                    this.onAddPrimitive(btn.dataset.primitive);
                }
            });
        });

        // Export button
        document.getElementById('export-btn').addEventListener('click', () => {
            if (this.onExport) this.onExport();
        });

        // Load OBJ button
        document.getElementById('load-obj-btn').addEventListener('click', () => {
            document.getElementById('file-input').click();
        });

        // File input
        document.getElementById('file-input').addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file && this.onLoadOBJ) {
                this.onLoadOBJ(file);
            }
            e.target.value = ''; // Reset for same file selection
        });

        // Delete button
        document.getElementById('delete-btn').addEventListener('click', () => {
            if (this.onDelete) this.onDelete();
        });

        // Duplicate button
        document.getElementById('duplicate-btn').addEventListener('click', () => {
            if (this.onDuplicate) this.onDuplicate();
        });

        // Radius slider
        document.getElementById('radius-slider').addEventListener('input', (e) => {
            this.radius = parseFloat(e.target.value);
            if (this.onRadiusChange) this.onRadiusChange(this.radius);
        });

        // Strength slider
        document.getElementById('strength-slider').addEventListener('input', (e) => {
            this.strength = parseFloat(e.target.value);
            if (this.onStrengthChange) this.onStrengthChange(this.strength);
        });

        // Transform inputs
        const transformInputs = ['pos-x', 'pos-y', 'pos-z', 'rot-y', 'scale'];
        transformInputs.forEach(id => {
            document.getElementById(id).addEventListener('change', () => {
                this.emitTransformChange();
            });
        });
    }

    selectBrush(brushType) {
        this.currentBrush = brushType;

        const buttons = document.querySelectorAll('.brush-btn');
        buttons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.brush === brushType);
        });

        if (this.onBrushChange) this.onBrushChange(brushType);
    }

    emitTransformChange() {
        if (!this.onTransformChange) return;

        const transform = {
            posX: parseFloat(document.getElementById('pos-x').value) || 0,
            posY: parseFloat(document.getElementById('pos-y').value) || 0,
            posZ: parseFloat(document.getElementById('pos-z').value) || 0,
            rotY: parseFloat(document.getElementById('rot-y').value) || 0,
            scale: parseFloat(document.getElementById('scale').value) || 1
        };

        this.onTransformChange(transform);
    }

    updateTransformPanel(model) {
        if (!model) {
            document.getElementById('pos-x').value = 0;
            document.getElementById('pos-y').value = 0;
            document.getElementById('pos-z').value = 0;
            document.getElementById('rot-y').value = 0;
            document.getElementById('scale').value = 1;
            return;
        }

        document.getElementById('pos-x').value = model.position[0].toFixed(2);
        document.getElementById('pos-y').value = model.position[1].toFixed(2);
        document.getElementById('pos-z').value = model.position[2].toFixed(2);
        document.getElementById('rot-y').value = model.eulerAngles[1].toFixed(0);
        document.getElementById('scale').value = model.scale[0].toFixed(2);
    }

    setMode(mode) {
        document.getElementById('current-mode').textContent = mode;
    }
}

export class ModelList {
    constructor() {
        this.container = document.getElementById('model-list');
        this.onSelect = null;
    }

    update(models, selectedModel) {
        this.container.innerHTML = '';

        for (const model of models) {
            const item = document.createElement('div');
            item.className = 'model-item';
            if (model === selectedModel) {
                item.classList.add('selected');
            }
            item.textContent = model.name;
            item.addEventListener('click', () => {
                if (this.onSelect) this.onSelect(model);
            });
            this.container.appendChild(item);
        }
    }
}
