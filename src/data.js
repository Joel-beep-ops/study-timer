// Shared look and buddy data
export const PALETTES = [
  ["#ff5a1f", "#e8221a", "#0d3a3a", "#f2a84b"], // Ember sunset
  ["#f25a57", "#3d7a5c", "#3b6e56", "#b9865f"], // Rose sage
  ["#d8e39a", "#6fa87a", "#1f1420", "#0d5a52"], // Cream mint
  ["#6fa87a", "#9fd6b0", "#1c1a2b", "#0f5a52"], // Mint dusk
  ["#e0c93a", "#e8862a", "#6a0d1e", "#c97a1e"], // Maroon gold
  ["#d4d84a", "#a89a12", "#1d7d5c", "#e0553a"], // Lime forest
  ["#0b7a6b", "#0a4a6b", "#d98700", "#0b4d45"], // Amber teal
  ["#2a6fb0", "#c9d86a", "#0a2a3a", "#5fb3c0"], // Ocean dusk
  ["#f08a6a", "#f4c7d0", "#5c2a3a", "#c64b5b"], // Blush
  ["#ff7a2a", "#0a7a6a", "#1b1410", "#ffb020"], // Teal ember
];
export const FONTS = ["Silkscreen", "Doto", "Inter", "Archivo", "Roboto Flex", "Space Grotesk", "Playfair Display", "DM Serif Display", "Bebas Neue", "Anton", "Oswald", "Bungee", "Orbitron", "Righteous", "Pacifico", "Caveat", "Monoton"];

// Cozy Town sheets (non-commercial license; see Settings notes)
const PLAYER = { size: "288px 2304px", idle: { y: -288, n: 6, dur: "0.6s", iter: "infinite" }, sit: { y: -1152, n: 4, dur: "1s", iter: "infinite" }, eat: { y: -1728, n: 6, dur: "1s", iter: "1" } };
const NEIGHBOR = { size: "288px 576px", idle: { y: -288, n: 6, dur: "0.6s", iter: "infinite" }, sit: { y: 0, n: 4, dur: "1s", iter: "infinite" }, eat: { y: -288, n: 6, dur: "0.6s", iter: "1" } };
// Kenney 3D characters (CC0) rendered to 8-frame sheets: rows idle, walk, sit (squat), eat (hop)
const KENNEY = { size: "384px 288px", idle: { y: 0, n: 8, dur: "1.2s", iter: "infinite" }, sit: { y: -144, n: 8, dur: "1.2s", iter: "infinite" }, eat: { y: -216, n: 8, dur: "1s", iter: "1" } };

export const BUDDIES = [
  { id: "player-1", label: "Player 1", src: "/buddy/player-1.png", ...PLAYER },
  { id: "player-2", label: "Player 2", src: "/buddy/player-2.png", ...PLAYER },
  { id: "barista", label: "Barista", src: "/buddy/neighbor-1.png", ...NEIGHBOR },
  { id: "baker", label: "Baker", src: "/buddy/neighbor-2.png", ...NEIGHBOR },
  { id: "adventurer", label: "Adventurer", src: "/buddy/kenney-adventurer.png", ...KENNEY },
  { id: "cyborg", label: "Cyborg", src: "/buddy/kenney-cyborg.png", ...KENNEY },
  { id: "human", label: "Human", src: "/buddy/kenney-human.png", ...KENNEY },
  { id: "human-f", label: "Human F", src: "/buddy/kenney-human-f.png", ...KENNEY },
  { id: "orangutan", label: "Orangutan", src: "/buddy/orangutan.png", ...KENNEY },
];
