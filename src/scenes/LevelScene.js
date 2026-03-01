class LevelScene extends Phaser.Scene {
    constructor() {
        super('LevelScene');
    }
    init(data) {
        this.levelIndex = (data && data.levelIndex !== undefined) ? data.levelIndex : 0;
    }

    create() {
        this.wordsData = this.cache.json.get('words').words;
        const levelsData = this.cache.json.get('levels').levels;
        this.levelData = levelsData[this.levelIndex];

        if (!this.levelData) {
            console.error("Level data not found for index:", this.levelIndex);
            return;
        }

        this.challengesData = this.levelData.challenges;

        this.worldRestore = 0; // 0 to 4
        this.totalInteractables = this.challengesData.length; // should be 4
        this.solvedIds = new Set();
        this.playerFrozen = false;
        this.victoryShown = false;
        this.canTransition = false;

        this.mapW = 960 * 1.5; // 1440
        this.mapH = 640 * 1.5; // 960

        // ── Background ────────────────────────────────────
        this.bg = this.add.image(0, 0, this.levelData.background).setOrigin(0).setDisplaySize(this.mapW, this.mapH);

        // ── Level Specific Mechanics ──────────────────────
        if (this.levelIndex === 1) { // Level 2: Castle
            this._createDragon();
        }

        // ── Place interactables ───────────────────────────
        this.interactables = [];
        this._placeSpirits();

        // Final portal (hidden initially)
        this.finalPortal = null;

        // ── Place player ──────────────────────────────────
        this._createPlayer();

        // ── Camera ────────────────────────────────────────
        this.cameras.main.setBounds(0, 0, this.mapW, this.mapH);
        this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

        // ── Localized Fog using RenderTexture & TileSprite ─────────────

        // 1. Create a full-map render texture to act as the mask. White = opaque fog, transparent = hole.
        this.fogMaskRT = this.add.renderTexture(0, 0, this.mapW, this.mapH)
            .setOrigin(0, 0)
            .setVisible(false); // Mask itself shouldn't be visible

        this.fogMaskRT.fill(0xffffff, 1); // Fill completely solid white

        // 2. Create the scrolling textured fog tile sprite covering the map
        const fogColor = parseInt(this.levelData.fog_color, 16);
        this.fogTileSprite = this.add.tileSprite(0, 0, this.mapW, this.mapH, 'tex_fog')
            .setOrigin(0, 0)
            .setTint(fogColor)
            .setAlpha(this.levelData.fog_alpha)
            .setDepth(500);

        // Apply the render texture as a Bitmap Mask (this masks the alpha channel)
        this.fogTileSprite.setMask(this.fogMaskRT.createBitmapMask());

        // Create the circular brush for erasing fog
        const brushGfx = this.make.graphics({ add: false });
        brushGfx.fillStyle(0xffffff, 1);
        brushGfx.fillCircle(250, 250, 250); // Radius 250
        brushGfx.generateTexture('fog_brush', 500, 500);

        // Create smaller brush for movement trail
        brushGfx.clear();
        brushGfx.fillStyle(0xffffff, 0.4); // slightly softer trail
        brushGfx.fillCircle(50, 50, 50);
        brushGfx.generateTexture('fog_trail', 100, 100);
        brushGfx.destroy();

        // ── Ambient Particles (Fireflies/Spores) ──────────
        this._createAmbientParticles();

        // ── HUD ───────────────────────────────────────────
        this._buildHUD();

        // ── UI Systems ────────────────────────────────────
        this.challengeModal = new ChallengeModal(this);
        this.breathingOverlay = new BreathingOverlay(this);

        // ── Interact prompt ───────────────────────────────
        this.promptSprite = this.add.image(0, 0, 'prompt_bg').setVisible(false).setDepth(200);
        this.promptText = this.add.text(0, 0, '[ E ]', {
            fontSize: '11px', fontFamily: 'Arial, sans-serif',
            color: '#1e293b', fontStyle: 'bold'
        }).setOrigin(0.5).setVisible(false).setDepth(201);

        // ── Input ─────────────────────────────────────────
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({
            up: 'W', down: 'S', left: 'A', right: 'D',
            up2: 'Z', left2: 'Q'
        });
        this.interactKey = this.input.keyboard.addKey('E');
        this.enterKey = this.input.keyboard.addKey('ENTER');
        this.interactKey.on('down', () => this._tryInteract());
        this.enterKey.on('down', () => this._tryInteract());

        // Erase initial fog around player spawn
        this.fogMaskRT.erase('fog_brush', this.player.x - 250, this.player.y - 250);
    }

    _createPlayer() {
        // Start bottom center
        const startX = this.mapW / 2;
        const startY = this.mapH - 150;

        const charKey = this.registry.get('selectedCharacter') || 'player_white';
        this.player = this.physics.add.sprite(startX, startY, charKey);
        this.player.setDepth(100);

        const scaleFactor = 0.12;
        this.player.setScale(scaleFactor);

        const frameW = this.player.width;
        const frameH = this.player.height;
        this.player.setSize(frameW * 0.5, frameH * 0.2);
        this.player.setOffset(frameW * 0.25, frameH * 0.8);

        this.player.setCollideWorldBounds(true);
        this.physics.world.setBounds(50, 50, this.mapW - 100, this.mapH - 100);

        this.playerDir = 'down';

        // Add wings in the Castle (Level 2) and Clouds (Level 3)
        if (this.levelIndex >= 1) {
            this.playerWings = this.add.sprite(startX, startY, 'spr_wings');
            this.playerWings.setDepth(this.player.depth - 1); // Behind player
            this.playerWings.setScale(0.5); // Shrink to match the tiny player

            // Subtle flap animation
            this.tweens.add({
                targets: this.playerWings,
                scaleX: 0.2, // Compress horizontally to flap
                duration: 200,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            if (this.levelIndex === 1) {
                // Feature introduction for Level 2
                const flyText = this.add.text(startX, startY - 80, "Tu peux voler maintenant !!!", {
                    fontSize: '18px', fontFamily: '"Inter", "Segoe UI", sans-serif',
                    color: '#fde047', fontStyle: 'bold', align: 'center', stroke: '#000000', strokeThickness: 4
                }).setOrigin(0.5).setDepth(200);

                this.tweens.add({
                    targets: flyText,
                    y: startY - 120,
                    alpha: 0,
                    duration: 4000,
                    ease: 'Sine.easeIn',
                    onComplete: () => flyText.destroy()
                });
            }
        }
    }

    _placeSpirits() {
        const positions = [
            { x: 300, y: 300 }, // Top Left
            { x: 1140, y: 300 }, // Top Right
            { x: 300, y: 700 }, // Bottom Left
            { x: 1140, y: 700 }  // Bottom Right
        ];

        this.challengesData.forEach((challenge, i) => {
            if (i >= positions.length) return;
            const pos = positions[i];
            const px = pos.x;
            const py = pos.y;

            const word = this.wordsData.find(w => w.id === challenge.wordId);
            const auraColor = word ? parseInt(word.aura.replace('#', ''), 16) : 0xffffff;

            const aura = this.add.circle(px, py, 45, auraColor, 0.25).setDepth(49);

            const sprite = this.add.image(px, py, this.levelData.npc_sprite).setDepth(50).setScale(0.08);
            sprite.setTint(auraColor);

            const emoji = this.add.text(px, py - 50, word ? word.emoji : '✨', {
                fontSize: '24px'
            }).setOrigin(0.5).setDepth(51);

            const interactable = {
                type: this.levelData.npc_sprite,
                challengeId: challenge.id,
                challenge: challenge,
                sprite: sprite,
                aura: aura,
                emoji: emoji,
                x: px, y: py,
                solved: false
            };

            this.interactables.push(interactable);

            // Float animation
            this.tweens.add({
                targets: [sprite, emoji],
                y: py - 10,
                duration: 1500 + Math.random() * 500,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            // Aura pulse
            this.tweens.add({
                targets: aura,
                scaleX: 1.25,
                scaleY: 1.25,
                alpha: 0.15,
                duration: 2000,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        });
    }

    _createAmbientParticles() {
        // Simple timer-based sparkles for maximum compatibility
        this.time.addEvent({
            delay: 500,
            loop: true,
            callback: () => {
                const px = Phaser.Math.Between(0, this.mapW);
                const py = Phaser.Math.Between(0, this.mapH);
                const s = this.add.image(px, py, 'sparkle')
                    .setDepth(60)
                    .setAlpha(0)
                    .setScale(0.3 + Math.random() * 0.7)
                    .setBlendMode(Phaser.BlendModes.ADD);
                this.tweens.add({
                    targets: s,
                    y: py - 30 - Math.random() * 40,
                    alpha: { from: 0, to: 0.5 },
                    duration: 2000 + Math.random() * 3000,
                    yoyo: true,
                    ease: 'Sine.easeInOut',
                    onComplete: () => s.destroy()
                });
            }
        });
    }

    _createDragon() {
        // Create a dragon that flies across the background periodically
        this.dragon = this.add.image(-200, 150, 'spr_dragon')
            .setDepth(9) // Behind fog (10), but above background (0)
            .setAlpha(0.6)
            .setScale(0.35);

        this._loopDragon();
    }

    _loopDragon() {
        // Randomize start height
        const startY = Phaser.Math.Between(100, 400);
        this.dragon.setPosition(-200, startY);

        this.tweens.add({
            targets: this.dragon,
            x: this.mapW + 200,
            y: startY - 100, // Slight upward angle
            duration: 12000,
            ease: 'Linear',
            onComplete: () => {
                // Wait a bit, then fly again
                this.time.delayedCall(Phaser.Math.Between(5000, 10000), () => {
                    this._loopDragon();
                });
            }
        });

        // Wing flap animation
        this.tweens.add({
            targets: this.dragon,
            scaleY: 0.6,
            duration: 400,
            yoyo: true,
            repeat: 12000 / 400, // repeat for the duration of the flight
            ease: 'Sine.easeInOut'
        });
    }

    _spawnFinalPortal() {
        const px = this.mapW / 2;
        const py = this.mapH / 2 - 100; // Center map

        const doorColor = parseInt(this.levelData.door_color, 16);
        const mist = this.add.circle(px, py, 80, doorColor, 0.3).setDepth(49);
        const sprite = this.add.image(px, py, 'door').setDepth(50).setScale(0.12);

        this.finalPortal = {
            type: 'portal',
            sprite: sprite,
            mist: mist,
            x: px, y: py
        };

        // Initial tiny scale to pop in
        sprite.setScale(0);
        mist.setScale(0);

        this.tweens.add({
            targets: sprite,
            scaleX: 0.15,
            scaleY: 0.15,
            duration: 1500,
            ease: 'Elastic.easeOut'
        });

        this.tweens.add({
            targets: mist,
            scaleX: 1.4,
            scaleY: 1.4,
            alpha: 0.1,
            duration: 2500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Reveal area around portal
        this.fogMaskRT.erase('fog_brush', px - 250, py - 250);
    }

    _buildHUD() {
        this.hudBg = this.add.image(148, 30, 'hud_bg').setScrollFactor(0).setDepth(900);

        this.hudTitle = this.add.text(18, 12, this.levelData.title, {
            fontSize: '14px', fontFamily: '"Inter", "Segoe UI", sans-serif',
            color: '#f8fafc', fontStyle: '600', letterSpacing: 1
        }).setScrollFactor(0).setDepth(901);

        this.hudBarBg = this.add.rectangle(118, 40, 200, 10, 0x1e293b)
            .setScrollFactor(0).setDepth(901);

        this.hudBarFill = this.add.rectangle(18, 40, 0, 10, 0x6366f1)
            .setScrollFactor(0).setDepth(902).setOrigin(0, 0.5);

        this.hudProgressText = this.add.text(225, 36, '0/4', {
            fontSize: '11px', fontFamily: 'Arial, sans-serif',
            color: '#94a3b8'
        }).setScrollFactor(0).setDepth(901);
    }

    update(time, delta) {
        if (this.challengeModal.active || this.breathingOverlay.active || this.playerFrozen) {
            this.player.setVelocity(0, 0);
            return;
        }

        // ── Player movement ──────────────────────────────
        let vx = 0, vy = 0;
        const speed = 250;

        if (this.cursors.left.isDown || this.wasd.left.isDown || this.wasd.left2.isDown) {
            vx = -speed;
            this.playerDir = 'left';
            this.player.setFlipX(true);
        } else if (this.cursors.right.isDown || this.wasd.right.isDown) {
            vx = speed;
            this.playerDir = 'right';
            this.player.setFlipX(false);
        }
        if (this.cursors.up.isDown || this.wasd.up.isDown || this.wasd.up2.isDown) {
            vy = -speed;
        } else if (this.cursors.down.isDown || this.wasd.down.isDown) {
            vy = speed;
        }

        if (vx !== 0 && vy !== 0) {
            vx *= 0.707;
            vy *= 0.707;
        }

        this.player.setVelocity(vx, vy);

        if (vx !== 0 || vy !== 0) {
            this.player.y += Math.sin(time / 50) * 1.5;
        }

        // Make wings follow player
        if (this.playerWings) {
            this.playerWings.setPosition(this.player.x, this.player.y - 5);
        }

        // Keep a small trail of clear fog behind player
        if (vx !== 0 || vy !== 0) {
            this.fogMaskRT.erase('fog_trail', this.player.x - 50, this.player.y - 50);
        }

        // Animate the textured fog!
        this.fogTileSprite.tilePositionX += 0.25;
        this.fogTileSprite.tilePositionY += 0.15;

        // ── Check proximity to Interactables & Portal ────
        let nearestInteractable = null;
        let nearestDist = Infinity;
        let nearPortal = false;

        // 1. Check portal priority
        if (this.finalPortal && !this.victoryShown) {
            const portalDist = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.finalPortal.x, this.finalPortal.y);
            if (portalDist < 200) {
                nearPortal = true;
            }
        }

        if (nearPortal) {
            // Show portal prompt
            this.promptSprite.setPosition(this.finalPortal.x, this.finalPortal.y - 70);
            this.promptSprite.setVisible(true);
            this.promptText.setText("Appuyer sur Entrée");
            this.promptText.setPosition(this.finalPortal.x, this.finalPortal.y - 70);
            this.promptSprite.setScale((this.promptText.width + 20) / 80, 1);
            this.promptText.setVisible(true);
            this.nearestInteractable = null; // Clear spirit focus
        } else {
            // 2. Check spirits
            for (const obj of this.interactables) {
                if (obj.solved) continue;
                const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, obj.x, obj.y);
                if (dist < 100 && dist < nearestDist) {
                    nearestDist = dist;
                    nearestInteractable = obj;
                }
            }

            this.nearestInteractable = nearestInteractable;

            if (nearestInteractable) {
                this.promptSprite.setPosition(nearestInteractable.x, nearestInteractable.y - 70);
                this.promptSprite.setVisible(true);
                // Reset text to default if needed
                if (this.promptText.text !== 'Entrée ou E') this.promptText.setText('Entrée ou E');
                this.promptText.setPosition(nearestInteractable.x, nearestInteractable.y - 70);
                this.promptSprite.setScale((this.promptText.width + 20) / 80, 1);
                this.promptText.setVisible(true);
            } else {
                this.promptSprite.setVisible(false);
                this.promptText.setVisible(false);
            }
        }

        // ── Update HUD ───────────────────────────────────
        const solved = this.solvedIds.size;
        this.hudBarFill.setSize(200 * (solved / this.totalInteractables), 10);
        this.hudProgressText.setText(`${solved}/${this.totalInteractables} esprits`);
    }

    _tryInteract() {
        if (this.challengeModal.active || this.breathingOverlay.active) return;

        // Check portal first
        if (this.finalPortal && !this.victoryShown) {
            const portalDist = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.finalPortal.x, this.finalPortal.y);
            if (portalDist < 200) { // Bumped up from 150 to be extra forgiving
                this.victoryShown = true;
                this.playerFrozen = true;
                this.promptSprite.setVisible(false);
                this.promptText.setVisible(false);
                this._showVictory();
                return;
            }
        }

        // Handle Enter to Next Level
        if (this.canTransition) {
            SynthAudio.playSelect();
            this.cameras.main.flash(500, 255, 255, 255);
            this.time.delayedCall(500, () => {
                if (this.levelIndex < 2) {
                    this.scene.restart({ levelIndex: this.levelIndex + 1 });
                } else {
                    this.scene.start('TitleScene');
                }
            });
            this.canTransition = false;
            return;
        }

        if (!this.nearestInteractable) return;

        const obj = this.nearestInteractable;
        this.playerFrozen = true;

        this.challengeModal.open(obj.challenge, this.wordsData, (success) => {
            this.playerFrozen = false;
            if (success) {
                this._resolveInteractable(obj);
            }
        });
    }

    _resolveInteractable(obj) {
        obj.solved = true;
        this.solvedIds.add(obj.challengeId);

        // Remove fog around the solved spirit
        this.fogMaskRT.erase('fog_brush', obj.x - 250, obj.y - 250);

        obj.sprite.clearTint(); // Returns to normal colors
        if (obj.aura) obj.aura.setFillStyle(0xffffff, 0.15);
        obj.emoji.setText('✨');

        // Sparkle at the location
        for (let i = 0; i < 8; i++) {
            const s = this.add.image(obj.x, obj.y, 'sparkle').setDepth(200).setScale(1.5);
            const angle = (i / 8) * Math.PI * 2;
            this.tweens.add({
                targets: s,
                x: obj.x + Math.cos(angle) * 50,
                y: obj.y + Math.sin(angle) * 50,
                alpha: 0,
                duration: 600,
                ease: 'Sine.easeOut',
                onComplete: () => s.destroy()
            });
        }

        // Check if all are solved to spawn portal
        if (this.solvedIds.size >= this.totalInteractables && !this.finalPortal) {
            this.time.delayedCall(1000, () => {
                this._spawnFinalPortal();

                // Global fog clear
                this.tweens.add({
                    targets: this.fogTileSprite,
                    alpha: 0,
                    duration: 2500,
                    ease: 'Sine.easeInOut'
                });

                // Flash to celebrate
                this.cameras.main.flash(500, 200, 200, 255);
            });
        }
    }

    _showVictory() {
        const cx = this.cameras.main.width / 2;
        const cy = this.cameras.main.height / 2;

        const container = this.add.container(0, 0).setDepth(2000).setScrollFactor(0);

        const bg = this.add.rectangle(cx, cy,
            this.cameras.main.width, this.cameras.main.height,
            0x0f172a, 0
        );
        container.add(bg);

        this.tweens.add({
            targets: bg,
            alpha: 0.85,
            duration: 1500,
            ease: 'Sine.easeInOut'
        });

        this.time.delayedCall(1000, () => {
            const emoji = this.add.text(cx, cy - 60, '🎉', {
                fontSize: '48px',
                fontFamily: '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'
            }).setOrigin(0.5).setAlpha(0).setScrollFactor(0);
            container.add(emoji);

            const titleText = (this.levelIndex < 2) ? 'Niveau Complété !' : 'Félicitations !';
            const title = this.add.text(cx, cy, titleText, {
                fontSize: '28px', fontFamily: 'Arial, sans-serif',
                color: '#fde047', fontStyle: 'bold'
            }).setOrigin(0.5).setAlpha(0).setScrollFactor(0);
            container.add(title);

            const subtitleText = (this.levelIndex < 2)
                ? 'Tu es prêt pour le prochain monde !\nAppuie sur Entrée.'
                : 'Merci d\'avoir joué !\nAppuie sur Entrée pour revenir au menu.';

            const subtitle = this.add.text(cx, cy + 50, subtitleText, {
                fontSize: '18px', fontFamily: 'Arial, sans-serif',
                color: '#e2e8f0', align: 'center', lineSpacing: 10
            }).setOrigin(0.5).setAlpha(0).setScrollFactor(0);
            container.add(subtitle);

            [emoji, title, subtitle].forEach((t, i) => {
                this.tweens.add({
                    targets: t,
                    alpha: 1,
                    y: t.y - 10,
                    duration: 800,
                    delay: i * 300,
                    ease: 'Sine.easeOut'
                });
            });

            // Transition to next level or menu
            this.time.delayedCall(1500, () => {
                this.canTransition = true;
            });
        });
    }
}
