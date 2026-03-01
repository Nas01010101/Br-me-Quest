class BreathingOverlay {
    constructor(scene) {
        this.scene = scene;
        this.container = scene.add.container(0, 0).setDepth(1100).setVisible(false).setScrollFactor(0);
        this.active = false;
        this.onComplete = null;
        this._build();
    }

    _build() {
        const cx = this.scene.cameras.main.width / 2;
        const cy = this.scene.cameras.main.height / 2;

        // Dim overlay
        this.bg = this.scene.add.rectangle(cx, cy,
            this.scene.cameras.main.width, this.scene.cameras.main.height,
            0x0f172a, 0.88
        );
        this.container.add(this.bg);

        // Breathing circle
        this.circle = this.scene.add.circle(cx, cy, 30, 0x6366f1, 0.6);
        this.circle.setStrokeStyle(3, 0xa78bfa);
        this.container.add(this.circle);

        // Instruction text
        this.instructionText = this.scene.add.text(cx, cy - 120,
            'Prenons un moment pour respirer', {
            fontSize: '20px', fontFamily: 'Arial, sans-serif',
            color: '#e2e8f0', align: 'center'
        }
        ).setOrigin(0.5);
        this.container.add(this.instructionText);

        // Phase text (Inspire / Expire)
        this.phaseText = this.scene.add.text(cx, cy + 100, '', {
            fontSize: '24px', fontFamily: 'Arial, sans-serif',
            color: '#a78bfa', fontStyle: 'bold', align: 'center'
        }).setOrigin(0.5);
        this.container.add(this.phaseText);

        // Progress dots
        this.dots = [];
        for (let i = 0; i < 4; i++) {
            const dot = this.scene.add.circle(cx - 30 + i * 20, cy + 140, 5, 0x475569);
            this.container.add(dot);
            this.dots.push(dot);
        }
    }

    show(onComplete) {
        this.active = true;
        this.onComplete = onComplete;
        this.container.setVisible(true);

        const cx = this.scene.cameras.main.width / 2;
        const cy = this.scene.cameras.main.height / 2;

        // Reset circle
        this.circle.setScale(1);
        this.circle.setPosition(cx, cy);
        this.dots.forEach(d => d.setFillStyle(0x475569));

        // 4 phases: inhale, exhale, inhale, exhale (2s each = 8s)
        const phases = [
            { text: 'Inspire...', scale: 2.5, duration: 2000 },
            { text: 'Expire...', scale: 1, duration: 2000 },
            { text: 'Inspire...', scale: 2.5, duration: 2000 },
            { text: 'Expire...', scale: 1, duration: 2000 }
        ];

        let delay = 500;
        phases.forEach((phase, i) => {
            this.scene.time.delayedCall(delay, () => {
                if (!this.active) return;
                this.phaseText.setText(phase.text);
                this.dots[i].setFillStyle(0xa78bfa);

                this.scene.tweens.add({
                    targets: this.circle,
                    scaleX: phase.scale,
                    scaleY: phase.scale,
                    duration: phase.duration,
                    ease: phase.scale > 1 ? 'Sine.easeInOut' : 'Sine.easeInOut'
                });
            });
            delay += phase.duration;
        });

        // Complete after all phases
        this.scene.time.delayedCall(delay + 500, () => {
            this.hide();
        });
    }

    hide() {
        this.active = false;
        this.container.setVisible(false);
        if (this.onComplete) {
            this.onComplete();
            this.onComplete = null;
        }
    }
}
