// A small tune of our own for title and quiet minutes: plucked strings over a drone, in a slow three.
const TUNE = [
  [0, 0], [1.5, 2], [2, 4], [3, 7], [4.5, 9], [5, 7], [6, 4], [7.5, 2], [8, 4], [9, 0], [10.5, -3], [11, 0],
  [12, 2], [13.5, 4], [14, 7], [15, 9], [16.5, 12], [17, 9], [18, 7], [19.5, 4], [20, 2], [21, 0],
];
const BASS = [[0, -12], [3, -5], [6, -8], [9, -5], [12, -10], [15, -3], [18, -5], [21, -12]];
const BEAT = 0.42;

export function tuneOnPluckedStrings(sounds, options) {
  let next = 0;
  let playing = false;
  let timer = 0;
  const strings = new Map();
  function string(audio, frequency) {
    const place = Math.round(frequency * 10);
    if (strings.has(place)) return strings.get(place);
    const rate = audio.sampleRate;
    const buffer = audio.createBuffer(1, rate * 2.4, rate);
    const data = buffer.getChannelData(0);
    const period = Math.max(2, Math.round(rate / frequency));
    for (let i = 0; i < period; i++) data[i] = Math.sin(i * 12.9898) * 0.5 + Math.sin(i / period * Math.PI * 2) * 0.5;
    for (let i = period; i < data.length; i++) data[i] = (data[i - period] + data[Math.max(0, i - period - 1)]) * 0.4975;
    strings.set(place, buffer);
    return buffer;
  }
  function pluck(at, note, loud) {
    const audio = sounds.context;
    const source = audio.createBufferSource();
    source.buffer = string(audio, 293.66 * Math.pow(2, note / 12));
    const gain = audio.createGain();
    gain.gain.value = loud * options.music / 100;
    source.connect(gain).connect(sounds.out);
    source.start(at);
  }
  function round() {
    if (!playing || !sounds.context) return;
    const now = sounds.context.currentTime;
    if (next < now + 2.5) {
      const start = Math.max(next, now + 0.1);
      for (const [beat, note] of TUNE) pluck(start + beat * BEAT, note, 0.15);
      for (const [beat, note] of BASS) pluck(start + beat * BEAT, note, 0.17);
      next = start + 24 * BEAT;
    }
    timer = setTimeout(round, 800);
  }
  return {
    play() { if (playing) return; playing = true; round(); },
    hush() { playing = false; clearTimeout(timer); },
  };
}
