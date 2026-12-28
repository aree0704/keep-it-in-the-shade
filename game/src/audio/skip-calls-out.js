// The skip's voice over the ice: HURRY, CLEAN, WHOA, sung by a small throat of two formants, each animal at its own pitch.
const PITCH = { otter: 330, badger: 190, puffin: 420, 'highland cow': 130, seal: 210, fox: 300, hare: 380, hedgehog: 340, owl: 250 };
const WORDS = {
  HURRY: [[0, 1, 650, 1100, 0.16], [0.18, 1.35, 380, 2100, 0.34]],
  CLEAN: [[0, 1.1, 420, 2000, 0.3]],
  WHOA: [[0, 1.25, 520, 900, 0.2], [0.18, 0.8, 420, 800, 0.4]],
  YES: [[0, 1.3, 560, 1900, 0.22]],
  OH: [[0, 1, 480, 850, 0.18], [0.2, 0.7, 420, 780, 0.45]],
};

export function skipCallsOut(sounds, animal, word) {
  const audio = sounds.context;
  const syllables = WORDS[word];
  if (!audio || !syllables) return;
  const base = PITCH[animal] ?? 260;
  for (const [after, high, first, second, last] of syllables) {
    const start = audio.currentTime + after;
    const voice = audio.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(base * high * 0.94, start);
    voice.frequency.linearRampToValueAtTime(base * high * 1.06, start + last * 0.4);
    voice.frequency.linearRampToValueAtTime(base * high * 0.9, start + last);
    const loud = audio.createGain();
    loud.gain.setValueAtTime(0.0001, start);
    loud.gain.linearRampToValueAtTime(0.32, start + 0.04);
    loud.gain.setTargetAtTime(0.0001, start + last * 0.7, 0.05);
    for (const [frequency, share] of [[first, 1], [second, 0.55]]) {
      const throat = audio.createBiquadFilter();
      throat.type = 'bandpass';
      throat.frequency.value = frequency;
      throat.Q.value = 7;
      const part = audio.createGain();
      part.gain.value = share;
      voice.connect(throat).connect(part).connect(loud);
    }
    loud.connect(sounds.out);
    voice.start(start);
    voice.stop(start + last + 0.3);
  }
}
