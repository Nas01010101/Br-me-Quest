class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }

    preload() {
        // Load data files
        this.load.json('words', 'src/data/words.json');
        this.load.json('challenges', 'src/data/challenges.json');
        this.load.json('levels', 'src/data/levels.json');

        // Load AI art assets
        this.load.image('bg_forest', 'assets/bg_forest.png');
        this.load.image('bg_castle', 'assets/bg_castle.png');
        this.load.image('bg_clouds', 'assets/bg_clouds.png');
        this.load.image('player_white', 'assets/spr_mage_white.png');
        this.load.image('player_brown', 'assets/spr_mage_brown.png');
        this.load.image('player_black', 'assets/spr_mage_black.png');
        this.load.image('spirit', 'assets/spr_spirit.png');
        this.load.image('spr_dragon', 'assets/spr_dragon.png');
        this.load.image('door', 'assets/spr_door.png');
        this.load.image('tex_fog', 'assets/tex_fog.png');
        this.load.audio('bgm', 'assets/bgm.ogg');
    }

    create() {
        this.generateTextures();
        this.scene.start('TitleScene');
    }

    generateTextures() {
        // ─── PROCEDURAL LEVEL ASSETS ─────────────────────
        // If we don't have actual AI images yet, generate placeholders quickly
        this._makeTexture('bg_castle', 1440, 960, (g) => {
            g.fillStyle(0x1a1a2e); // dark stone blue
            g.fillRect(0, 0, 1440, 960);
            g.fillStyle(0x16213e);
            for (let i = 0; i < 100; i++) {
                g.fillRect(Math.random() * 1440, Math.random() * 960, 40 + Math.random() * 60, 20 + Math.random() * 30);
            }
        });
        this._makeTexture('bg_clouds', 1440, 960, (g) => {
            g.fillStyle(0x87CEEB); // sky blue
            g.fillRect(0, 0, 1440, 960);
            g.fillStyle(0xffffff);
            g.setAlpha(0.6);
            for (let i = 0; i < 50; i++) {
                g.fillCircle(Math.random() * 1440, Math.random() * 960, 50 + Math.random() * 150);
            }
            g.setAlpha(1);
        });

        // New NPCs (since we only have spr_spirit.png)
        this._makeTexture('ghost', 64, 64, (g) => {
            g.fillStyle(0xffffff, 0.8);
            g.fillCircle(32, 24, 20);
            g.fillTriangle(12, 24, 52, 24, 32, 60);
        });
        this._makeTexture('golem', 64, 64, (g) => {
            g.fillStyle(0x7f8c8d);
            g.fillRoundedRect(16, 16, 32, 40, 8);
            g.fillStyle(0x95a5a6);
            g.fillCircle(32, 16, 12);
            g.fillStyle(0xf1c40f); // glowing eyes
            g.fillCircle(28, 14, 3);
            g.fillCircle(36, 14, 3);
        });
        // Removed spr_dragon procedural texture since we have an AI asset
        // ─── EFFECTS & EXTRAS ────────────────────────────
        this._makeTexture('spr_wings', 120, 60, (g) => {
            g.fillStyle(0xffffff, 0.9);
            // Left wing
            g.fillEllipse(30, 30, 50, 20);
            g.fillEllipse(20, 40, 40, 15);
            // Right wing
            g.fillEllipse(90, 30, 50, 20);
            g.fillEllipse(100, 40, 40, 15);
        });

        // ─── UI PANEL ────────────────────────────────────
        this._makeTexture('ui_panel', 400, 350, (g) => {
            g.fillStyle(0x0a0f1a); // Very dark, elegant navy
            g.setAlpha(0.95);
            g.fillRoundedRect(0, 0, 400, 350, 12);
            g.setAlpha(1);
            g.lineStyle(1, 0x334155); // Thin, subtle border
            g.strokeRoundedRect(0, 0, 400, 350, 12);
        });

        // ─── BUTTON ──────────────────────────────────────
        this._makeTexture('btn_normal', 240, 48, (g) => {
            g.fillStyle(0x1e293b);
            g.fillRoundedRect(0, 0, 240, 48, 6);
            g.lineStyle(1, 0x334155);
            g.strokeRoundedRect(0, 0, 240, 48, 6);
        });
        this._makeTexture('btn_hover', 240, 48, (g) => {
            g.fillStyle(0x334155);
            g.fillRoundedRect(0, 0, 240, 48, 6);
            g.lineStyle(1, 0x64748b);
            g.strokeRoundedRect(0, 0, 240, 48, 6);
        });
        this._makeTexture('btn_correct', 240, 48, (g) => {
            g.fillStyle(0x064e3b); // Deep lush green
            g.fillRoundedRect(0, 0, 240, 48, 6);
            g.lineStyle(1, 0x10b981);
            g.strokeRoundedRect(0, 0, 240, 48, 6);
        });
        this._makeTexture('btn_wrong', 240, 48, (g) => {
            g.fillStyle(0x450a0a); // Deep red
            g.fillRoundedRect(0, 0, 240, 48, 6);
            g.lineStyle(1, 0xef4444);
            g.strokeRoundedRect(0, 0, 240, 48, 6);
        });

        // ─── INTERACT PROMPT ─────────────────────────────
        this._makeTexture('prompt_bg', 80, 24, (g) => {
            g.fillStyle(0xffffff);
            g.setAlpha(0.9);
            g.fillRoundedRect(0, 0, 80, 24, 6);
        });

        // ─── SPARKLE PARTICLE ────────────────────────────
        this._makeTexture('sparkle', 8, 8, (g) => {
            g.fillStyle(0xffffff);
            g.fillRect(3, 0, 2, 8);
            g.fillRect(0, 3, 8, 2);
            g.fillStyle(0xfde047);
            g.fillRect(3, 3, 2, 2);
        });

        // ─── HUD BAR BG ─────────────────────────────────
        this._makeTexture('hud_bg', 280, 52, (g) => {
            g.fillStyle(0x0f172a);
            g.setAlpha(0.8);
            g.fillRoundedRect(0, 0, 280, 52, 10);
            g.setAlpha(1);
            g.lineStyle(1, 0x334155);
            g.strokeRoundedRect(0, 0, 280, 52, 10);
        });
    }

    _makeTexture(key, w, h, drawFn) {
        const g = this.make.graphics({ add: false });
        drawFn(g);
        g.generateTexture(key, w, h);
        g.destroy();
    }
}
