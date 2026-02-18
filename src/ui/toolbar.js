// src/ui/toolbar.js
// UI event handling for brush selection and parameters

export class Toolbar {
    constructor() {
        this.currentBrush = 'grab';
        this.radius = 0.15;
        this.strength = 0.5;

        this.onBrushChange = null;
        this.onRadiusChange = null;
        this.onStrengthChange = null;
        this.onExport = null;

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Brush buttons
        const brushButtons = document.querySelectorAll('.brush-btn[data-brush]');
        brushButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.selectBrush(btn.dataset.brush);
            });
        });

        // Export button
        const exportBtn = document.getElementById('export-btn');
        exportBtn.addEventListener('click', () => {
            if (this.onExport) this.onExport();
        });

        // Radius slider
        const radiusSlider = document.getElementById('radius-slider');
        radiusSlider.addEventListener('input', (e) => {
            this.radius = parseFloat(e.target.value);
            if (this.onRadiusChange) this.onRadiusChange(this.radius);
        });

        // Strength slider
        const strengthSlider = document.getElementById('strength-slider');
        strengthSlider.addEventListener('input', (e) => {
            this.strength = parseFloat(e.target.value);
            if (this.onStrengthChange) this.onStrengthChange(this.strength);
        });
    }

    selectBrush(brushType) {
        this.currentBrush = brushType;

        // Update button states
        const buttons = document.querySelectorAll('.brush-btn[data-brush]');
        buttons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.brush === brushType);
        });

        if (this.onBrushChange) this.onBrushChange(brushType);
    }
}
