class CharacterSelectScene extends Phaser.Scene {
    constructor() {
        super('CharacterSelectScene');
    }

    create() {
        const cx = this.cameras.main.width / 2;
        const cy = this.cameras.main.height / 2;

        // Background
        this.add.image(0, 0, 'bg_forest').setOrigin(0)
            .setDisplaySize(this.cameras.main.width, this.cameras.main.height)
            .setAlpha(0.4);

        // Title
        this.add.text(cx, cy - 180, 'Choisis ton personnage', {
            fontSize: '32px', fontFamily: 'Arial, sans-serif',
            color: '#fde047', fontStyle: 'bold'
        }).setOrigin(0.5);

        // Characters options
        const characters = [
            { key: 'player_white', label: 'Mage 1' },
            { key: 'player_brown', label: 'Mage 2' },
            { key: 'player_black', label: 'Mage 3' }
        ];

        const spacing = 200;
        const startX = cx - spacing;

        characters.forEach((char, index) => {
            const px = startX + index * spacing;
            const py = cy;

            // Character sprite
            const sprite = this.add.image(px, py, char.key).setScale(0.12).setInteractive({ useHandCursor: true });

            // Hover effects
            sprite.on('pointerover', () => {
                sprite.setScale(0.14);
                SynthAudio.playHover();
            });
            sprite.on('pointerout', () => {
                sprite.setScale(0.12);
            });

            // Selection
            sprite.on('pointerdown', () => {
                this._selectCharacter(char.key);
            });

            // Label
            this.add.text(px, py + 120, char.label, {
                fontSize: '18px', fontFamily: 'Arial, sans-serif',
                color: '#e2e8f0', fontStyle: 'bold'
            }).setOrigin(0.5);
        });
    }

    _selectCharacter(characterKey) {
        SynthAudio.playSelect();
        // Flash effect
        this.cameras.main.flash(500, 255, 255, 255);

        // Save choice in registry
        this.registry.set('selectedCharacter', characterKey);

        // Start game
        this.time.delayedCall(500, () => {
            this.scene.start('LevelScene', { levelIndex: 0 });
        });
    }
}
