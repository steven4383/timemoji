// Clock settings, shared shape with the VS Code extension (vscode-clock/extension.js).
const DESIGN_VERSION = 8;
const DEFAULTS = {
  designVersion: DESIGN_VERSION,
  showDate: true,
  hourly: true,
  skyTint: true,
  hourTrail: true,
  progress: true,
  feed: true,
  tossBounce: true,
  knockOver: true,
  size: 'large',
  emoji: 'smile',
  alignment: 'top-right',
  // On a wallpaper the card needs more body than in a VS Code side bar.
  opacity: 45
};
const SIZES = ['emoji', 'small', 'medium', 'large'];
const EMOJI_SETS = ['auto', 'smile', 'cool', 'party', 'love', 'coffee', 'rocket', 'clock', 'sleepy'];
const ALIGNMENTS = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right', 'custom'
];

function normalizePosition(value) {
  if (!value || !Number.isFinite(value.x) || !Number.isFinite(value.y)) return null;
  return { x: Math.max(0, Math.min(1, value.x)), y: Math.max(0, Math.min(1, value.y)) };
}

function normalizeSettings(value) {
  const source = value && typeof value === 'object' ? value : {};
  const bool = key => Boolean(source[key] ?? DEFAULTS[key]);
  return {
    designVersion: DESIGN_VERSION,
    showDate: bool('showDate'),
    hourly: bool('hourly'),
    skyTint: bool('skyTint'),
    hourTrail: bool('hourTrail'),
    progress: bool('progress'),
    feed: bool('feed'),
    tossBounce: bool('tossBounce'),
    knockOver: bool('knockOver'),
    // Where the card was dragged on screen, as fractions of the free space.
    position: normalizePosition(source.position),
    size: SIZES.includes(source.size) ? source.size : DEFAULTS.size,
    emoji: EMOJI_SETS.includes(source.emoji) ? source.emoji : DEFAULTS.emoji,
    alignment: ALIGNMENTS.includes(source.alignment) ? source.alignment : DEFAULTS.alignment,
    opacity: Math.max(0, Math.min(100, Number(source.opacity ?? DEFAULTS.opacity) || 0))
  };
}

module.exports = { normalizeSettings, DEFAULTS };
