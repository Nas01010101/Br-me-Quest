class TitleScene extends Phaser.Scene {
    constructor() {
        super('TitleScene');
    }

    create() {
        const cx = this.cameras.main.width / 2;
        const cy = this.cameras.main.height / 2;

        // Background
        this.add.image(0, 0, 'bg_forest').setOrigin(0)
            .setDisplaySize(this.cameras.main.width, this.cameras.main.height)
            .setAlpha(0.6);

        // Title text - Epuré / Professional
        this.add.text(cx, cy - 80, 'Brûme Quest', {
            fontSize: '72px',
            fontFamily: '"Cinzel", "Georgia", "Times New Roman", serif', // Elegant serif
            color: '#f8fafc',
            fontStyle: 'normal',
            letterSpacing: 4,
            shadow: { offsetX: 0, offsetY: 4, color: '#000000', blur: 10, fill: true, opacity: 0.5 }
        }).setOrigin(0.5);

        this.add.text(cx, cy + 10, 'Apprendre les émotions', {
            fontSize: '20px',
            fontFamily: '"Inter", "Segoe UI", sans-serif',
            color: '#94a3b8',
            letterSpacing: 2
        }).setOrigin(0.5);

        // Prompt text
        const promptText = this.add.text(cx, cy + 140, 'APPUYEZ SUR ENTRER', {
            fontSize: '16px',
            fontFamily: '"Inter", "Segoe UI", sans-serif',
            color: '#cbd5e1',
            letterSpacing: 4
        }).setOrigin(0.5);

        // Blinking effect for prompt
        this.tweens.add({
            targets: promptText,
            alpha: 0,
            duration: 800,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });

        // Play BGM if not already playing
        try {
            if (!this.sound.get('bgm') || !this.sound.get('bgm').isPlaying) {
                this.sound.play('bgm', { loop: true, volume: 0.25 });
            }
        } catch (e) {
            console.warn('BGM play failed:', e);
        }

        const startGame = () => {
            SynthAudio.init(); // Init audio context on first user gesture
            SynthAudio.playSelect();
            this.cameras.main.flash(500, 255, 255, 255);
            this.time.delayedCall(500, () => {
                this.scene.start('CharacterSelectScene');
            });
        };

        // Input listener
        this.input.keyboard.once('keydown-ENTER', startGame);
        // Fallback: also allow clicking anywhere
        this.input.once('pointerdown', startGame);
    }
}
