class ChallengeModal {
    constructor(scene) {
        this.scene = scene;
        this.container = scene.add.container(0, 0).setDepth(1000).setVisible(false).setScrollFactor(0);
        this.active = false;
        this.currentChallenge = null;
        this.selectedIndex = 0;
        this.mistakesInRow = 0;
        this.buttons = [];
        this.resolved = false;
        this.onResolve = null;

        this._build();
        this._setupInput();
    }

    _build() {
        const W = this.scene.cameras.main.width;
        const H = this.scene.cameras.main.height;
        const cx = W / 2;
        const cy = H / 2;

        // Dim background
        this.dimBg = this.scene.add.rectangle(cx, cy, W, H, 0x0f172a, 0.82)
            .setInteractive()
            .setScrollFactor(0);
        this.container.add(this.dimBg);

        // Panel background
        this.panel = this.scene.add.image(cx, cy, 'ui_panel');
        this.container.add(this.panel);

        // Emoji / spirit display
        this.emojiText = this.scene.add.text(cx, cy - 165, '', {
            fontSize: '70px', // Shrunk slightly
            fontFamily: '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif',
            align: 'center'
        }).setOrigin(0.5);
        this.container.add(this.emojiText);

        // Situation text (for JE_SUIS)
        this.situationText = this.scene.add.text(cx, cy - 95, '', {
            fontSize: '14px', fontFamily: 'Arial, sans-serif',
            color: '#94a3b8', align: 'center', wordWrap: { width: 340 }
        }).setOrigin(0.5);
        this.container.add(this.situationText);

        // Prompt text
        this.promptText = this.scene.add.text(cx, cy - 90, '', {
            fontSize: '18px', fontFamily: '"Inter", "Segoe UI", sans-serif',
            color: '#f8fafc', fontStyle: '500', align: 'center', letterSpacing: 1,
            wordWrap: { width: 340 }
        }).setOrigin(0.5);
        this.container.add(this.promptText);

        // Template text for JE_SUIS
        this.templateText = this.scene.add.text(cx, cy - 50, '', {
            fontSize: '15px', fontFamily: '"Inter", "Segoe UI", sans-serif',
            color: '#a78bfa', fontStyle: 'italic', align: 'center', wordWrap: { width: 340 }
        }).setOrigin(0.5);
        this.container.add(this.templateText);

        // Three button slots
        this.buttons = [];
        for (let i = 0; i < 3; i++) {
            const by = cy + 25 + i * 54;

            const btnBg = this.scene.add.image(cx, by, 'btn_normal')
                .setInteractive({ useHandCursor: true })
                .setScrollFactor(0);

            const btnText = this.scene.add.text(cx, by, '', {
                fontSize: '14px', fontFamily: '"Inter", "Segoe UI", sans-serif',
                color: '#f1f5f9', fontStyle: '600', align: 'center',
                wordWrap: { width: 220 }
            }).setOrigin(0.5).setScrollFactor(0);

            this.container.add(btnBg);
            this.container.add(btnText);

            const btn = { bg: btnBg, text: btnText, index: i, choice: '', status: 'normal' };

            btnBg.on('pointerover', () => {
                this._onHover(i);
                SynthAudio.playHover();
            });
            btnBg.on('pointerdown', () => {
                SynthAudio.playSelect();
                this._onSelect(i);
            });

            this.buttons.push(btn);
        }

        // Feedback text
        this.feedbackText = this.scene.add.text(cx, cy + 155, '', {
            fontSize: '14px', fontFamily: '"Inter", "Segoe UI", sans-serif',
            color: '#94a3b8', align: 'center'
        }).setOrigin(0.5);
        this.container.add(this.feedbackText);
    }

    _setupInput() {
        this.scene.input.keyboard.on('keydown', (event) => {
            if (!this.active || this.resolved) return;

            switch (event.key) {
                case 'ArrowUp':
                    this.selectedIndex = Math.max(0, this.selectedIndex - 1);
                    this._updateSelection();
                    break;
                case 'ArrowDown':
                    this.selectedIndex = Math.min(this.buttons.length - 1, this.selectedIndex + 1);
                    this._updateSelection();
                    break;
                case 'Enter':
                    this._onSelect(this.selectedIndex);
                    break;
                case '1': this._onSelect(0); break;
                case '2': this._onSelect(1); break;
                case '3': this._onSelect(2); break;
            }
        });
    }

    open(challengeData, wordsData, onResolve) {
        this.active = true;
        this.resolved = false;
        this.currentChallenge = challengeData;
        this.onResolve = onResolve;
        this.selectedIndex = 0;
        this.container.setVisible(true);
        this.feedbackText.setText('');

        // Find the word data
        const word = wordsData.find(w => w.id === challengeData.wordId);

        // Set emoji
        this.emojiText.setText(word ? word.emoji : '✨');

        // Set texts based on type
        this.situationText.setVisible(false);
        this.templateText.setVisible(false);

        if (challengeData.type === 'FILL_IN') {
            this.promptText.setText("Complète la phrase :");
            this.templateText.setText(challengeData.sentence);
            this.templateText.setVisible(true);
        } else if (challengeData.type === 'SENTENCE') {
            this.promptText.setText("Que dis-tu dans cette situation ?");
        } else {
            this.promptText.setText("Trouve l'émotion ?");
        }

        // Shuffle and assign choices
        const shuffled = Phaser.Utils.Array.Shuffle([...challengeData.choices]);
        for (let i = 0; i < 3; i++) {
            const btn = this.buttons[i];
            if (i < shuffled.length) {
                btn.choice = shuffled[i];
                btn.text.setText(shuffled[i]);
                btn.bg.setVisible(true);
                btn.text.setVisible(true);
                btn.status = 'normal';
                btn.bg.setTexture('btn_normal');
                btn.text.setColor('#cbd5e1');
            } else {
                btn.bg.setVisible(false);
                btn.text.setVisible(false);
            }
        }

        this._updateSelection();

        // Entry animation
        this.container.setAlpha(0);
        this.scene.tweens.add({
            targets: this.container,
            alpha: 1,
            duration: 300,
            ease: 'Sine.easeOut',
            onComplete: () => {
                // Play audio when modal opens (NPC says the emotion)
                const correctWord = this.currentChallenge.wordId;
                this._pronounce(correctWord);
            }
        });
    }

    _onHover(index) {
        if (!this.active || this.resolved) return;
        this.selectedIndex = index;
        this._updateSelection();
    }

    _updateSelection() {
        this.buttons.forEach((btn, i) => {
            if (btn.status === 'normal') {
                if (i === this.selectedIndex) {
                    btn.bg.setTexture('btn_hover');
                    btn.text.setColor('#e2e8f0');
                } else {
                    btn.bg.setTexture('btn_normal');
                    btn.text.setColor('#cbd5e1');
                }
            }
        });
    }

    _onSelect(index) {
        if (!this.active || this.resolved) return;
        const btn = this.buttons[index];
        if (!btn || !btn.bg.visible || btn.status !== 'normal') return;

        this.selectedIndex = index;

        // Pronounce the word
        this._pronounce(btn.choice);

        // Find correct answer text
        let correctText = '';
        if (this.currentChallenge.type === 'SENTENCE') {
            // For sentence types, the correct sentence is the one in choices that corresponds to the wordId.
            // But since the JSON doesn't map them explicitly, we know the correct sentence ALWAYS contains the correct word.
            const word = this.scene.cache.json.get('words').words.find(w => w.id === this.currentChallenge.wordId);
            const wordStr = word ? word.text : this.currentChallenge.wordId;
            correctText = this.currentChallenge.choices.find(c => c.toLowerCase().includes(wordStr.toLowerCase())) || this.currentChallenge.choices[0];
        } else {
            // Normal / fill in
            const word = this.scene.cache.json.get('words').words.find(w => w.id === this.currentChallenge.wordId);
            correctText = word ? word.text : this.currentChallenge.wordId;
        }

        if (btn.choice === correctText) {
            // ── CORRECT ──
            SynthAudio.playSuccess();
            this.resolved = true;
            btn.status = 'correct';
            btn.bg.setTexture('btn_correct');
            btn.text.setColor('#86efac');
            this.feedbackText.setText('✨ Bravo !');
            this.feedbackText.setColor('#22c55e');
            this.mistakesInRow = 0;

            // Sparkle effect
            this._sparkle();

            // Close after short delay
            this.scene.time.delayedCall(1000, () => {
                this._close(true);
            });
        } else {
            // ── INCORRECT ──
            btn.status = 'wrong';
            btn.bg.setTexture('btn_wrong');
            btn.text.setColor('#fecaca');
            this.mistakesInRow++;

            // Shake the button
            this.scene.tweens.add({
                targets: btn.bg,
                x: btn.bg.x - 5,
                duration: 50,
                yoyo: true,
                repeat: 3,
                ease: 'Sine.easeInOut',
                onComplete: () => {
                    // Reset after shake if not reaching 3 mistakes
                    if (this.mistakesInRow < 3) {
                        this.feedbackText.setText('Ce n\'est pas grave, continue d\'essayer ! 😊');
                        this.feedbackText.setColor('#fbbf24'); // A warmer, friendlier color
                    }
                }
            });
            // Shake text too
            this.scene.tweens.add({
                targets: btn.text,
                x: btn.text.x - 5,
                duration: 50,
                yoyo: true,
                repeat: 3,
                ease: 'Sine.easeInOut'
            });

            // Check for breathing break
            if (this.mistakesInRow >= 3) {
                this.scene.time.delayedCall(600, () => {
                    this._triggerBreathing();
                });
            }
        }
    }

    _triggerBreathing() {
        // Hide modal temporarily
        this.container.setVisible(false);

        // Show breathing overlay
        const breathing = this.scene.breathingOverlay;
        if (breathing) {
            breathing.show(() => {
                // After breathing, reopen the SAME challenge
                this.mistakesInRow = 0;
                // Reset button statuses
                this.buttons.forEach(btn => {
                    btn.status = 'normal';
                    btn.bg.setTexture('btn_normal');
                    btn.text.setColor('#cbd5e1');
                });
                this.feedbackText.setText('');
                this.container.setVisible(true);
                this._updateSelection();
            });
        }
    }

    _sparkle() {
        const cx = this.scene.cameras.main.width / 2;
        const cy = this.scene.cameras.main.height / 2;
        for (let i = 0; i < 12; i++) {
            const s = this.scene.add.image(cx, cy - 50, 'sparkle').setScrollFactor(0).setDepth(1050);
            const angle = (i / 12) * Math.PI * 2;
            const dist = 40 + Math.random() * 40;
            this.scene.tweens.add({
                targets: s,
                x: cx + Math.cos(angle) * dist,
                y: cy - 50 + Math.sin(angle) * dist,
                alpha: 0,
                scale: 0.5 + Math.random(),
                duration: 600 + Math.random() * 400,
                ease: 'Sine.easeOut',
                onComplete: () => s.destroy()
            });
        }
    }

    _pronounce(word) {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(word);
            utterance.lang = 'fr-FR';
            utterance.rate = 0.85;
            // Try to find a French voice
            const voices = window.speechSynthesis.getVoices();
            const frVoice = voices.find(v => v.lang.startsWith('fr'));
            if (frVoice) utterance.voice = frVoice;
            window.speechSynthesis.speak(utterance);
        }
    }

    _close(success) {
        this.scene.tweens.add({
            targets: this.container,
            alpha: 0,
            duration: 300,
            ease: 'Sine.easeIn',
            onComplete: () => {
                this.active = false;
                this.container.setVisible(false);
                this.container.setAlpha(1);
                if (this.onResolve) {
                    this.onResolve(success);
                }
            }
        });
    }
}
