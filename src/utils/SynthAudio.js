class SynthAudio {
    static init() {
        try {
            if (!SynthAudio.ctx) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                SynthAudio.ctx = new AudioContext();
            }
        } catch (e) {
            console.warn("SynthAudio init failed:", e);
        }
    }

    static playHover() {
        try {
            if (!SynthAudio.ctx) return;
            const ctx = SynthAudio.ctx;
            if (ctx.state === 'suspended') ctx.resume();

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(400, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.1);

            gain.gain.setValueAtTime(0.001, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.1);
        } catch (e) {
            console.warn("SynthAudio hover failed:", e);
        }
    }

    static playSelect() {
        try {
            if (!SynthAudio.ctx) return;
            const ctx = SynthAudio.ctx;
            if (ctx.state === 'suspended') ctx.resume();

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(600, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.15);

            gain.gain.setValueAtTime(0.001, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.15);
        } catch (e) {
            console.warn("SynthAudio select failed:", e);
        }
    }

    static playSuccess() {
        try {
            if (!SynthAudio.ctx) return;
            const ctx = SynthAudio.ctx;
            if (ctx.state === 'suspended') ctx.resume();

            const osc1 = ctx.createOscillator();
            const osc2 = ctx.createOscillator();
            const gain = ctx.createGain();

            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(ctx.destination);

            osc1.type = 'square';
            osc2.type = 'triangle';

            // C major arpeggio very fast
            const notes = [523.25, 659.25, 783.99, 1046.50];
            let time = ctx.currentTime;

            notes.forEach((freq, i) => {
                const step = 0.08;
                osc1.frequency.setValueAtTime(freq, time + i * step);
                osc2.frequency.setValueAtTime(freq * 1.01, time + i * step); // slight detune
            });

            gain.gain.setValueAtTime(0.001, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

            osc1.start(ctx.currentTime);
            osc1.stop(ctx.currentTime + 0.35);
            osc2.start(ctx.currentTime);
            osc2.stop(ctx.currentTime + 0.35);
        } catch (e) {
            console.warn("SynthAudio success failed:", e);
        }
    }

    static playError() {
        try {
            if (!SynthAudio.ctx) return;
            const ctx = SynthAudio.ctx;
            if (ctx.state === 'suspended') ctx.resume();

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(300, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.2);

            gain.gain.setValueAtTime(0.001, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.2);
        } catch (e) {
            console.warn("SynthAudio error failed:", e);
        }
    }
}
