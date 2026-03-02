# Brûme Quest: Le Voyage des Émotions

Second Place - Game Jam UdeM 2026

"Brûme Quest" is a 2D RPG-style web game built with Phaser 3 and JavaScript. Players journey through three distinct environments—a magical forest, a medieval castle, and a celestial kingdom—to dispel the fog of negative emotions.

## Theme & Objective

Developed for the Game Jam UdeM 2026, the game's theme revolves around emotional regulation and learning French vocabulary related to emotions. It provides an interactive, accessible way to practice mindfulness and language skills in a gaming environment.

## Gameplay Features

- Progressive Learning Curve:
  - Level 1 (Forest): Match the emotion emoji to the correct French word.
  - Level 2 (Castle): Fill-in-the-blank sentences using contextual vocabulary.
  - Level 3 (Sky Realm): Choose the most fitting sentence for the scenario.
- Emotion Resolution Protocol: Engage in a mindfulness breathing exercise when interacting with a "spirit", fostering emotional regulation strategies.
- Dynamic Environments: The dense fog fades dynamically as you heal the spirits in the region, returning light to the world.
- Synthesized Audio: Procedural audio events, keeping the application lightweight.

## Installation & Setup

No complex build tools necessary. Serve the directory with any static web server!

```bash
# Using Python
python3 -m http.server 8080

# Using Node.js
npx serve
```
Then navigate to `http://localhost:8080` in your web browser.

## Project Structure

- `assets/` - Image and audio assets for the game (Tilemaps, Sprite sheets, Backgrounds).
- `src/scenes/` - Phaser Scenes encompassing game states.
- `src/ui/` - Interface classes (`ChallengeModal.js` and `BreathingOverlay.js`).
- `src/data/` - JSON configuration for words, challenges, and level design.

## Credits & Resources

Certain foundational sprites and tilesets utilized in this project were sourced from [OpenGameArt.org](https://opengameart.org). These environmental graphics and level components were subsequently enhanced using Gemini 3.1.
