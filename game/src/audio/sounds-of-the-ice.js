// The stone growls on frost and falls silent in a lane; brushes scrub, stones ring when they knock, sweepers pant.
export function soundsOfTheIce(options) {
  let audio = null;
  let growl = null;
  let scrub = null;
  let master = null;
  let hiss = null;

  function wake() {
    if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
    const Context = globalThis.AudioContext;
    if (!Context) return;
    audio = new Context();
    master = audio.createGain();
    // A hard knock over a growling stone would be louder than the loudspeaker can be: hold the peaks down.
    const lid = audio.createDynamicsCompressor();
    Object.entries({ threshold: -9, knee: 6, ratio: 12, attack: 0.002, release: 0.12 }).forEach(([name, value]) => { lid[name].value = value; });
    const room = audio.createGain();
    room.gain.value = 0.8;
    master.connect(lid).connect(room).connect(audio.destination);
    hiss = noise(audio, 2);
    growl = loop(170, 'lowpass', 0.8);
    growl.over = loop(620, 'bandpass', 0.6);
    scrub = loop(3400, 'bandpass', 0.7);
    loudness();
  }

  function loop(frequency, type, sharp) {
    const source = audio.createBufferSource();
    source.buffer = hiss;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = sharp;
    const gain = audio.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(master);
    source.start();
    return { filter, gain };
  }

  function loudness() {
    if (master) master.gain.setTargetAtTime(options.sound / 100, audio.currentTime, 0.05);
  }

  return {
    wake, loudness,
    get context() { return audio; },
    get out() { return master; },
    // speed in metres a second, glass 0 frost to 1 lane, brushing 0..1, breath 0..1
    running(speed, glass, brushing, seconds) {
      if (!audio) return;
      const now = audio.currentTime;
      const rough = 1 - 0.88 * glass;
      growl.gain.gain.setTargetAtTime(Math.min(0.4, speed * 0.15) * rough, now, 0.07);
      growl.filter.frequency.setTargetAtTime(110 + speed * 55, now, 0.1);
      growl.over.gain.gain.setTargetAtTime(Math.min(0.13, speed * 0.05) * rough, now, 0.07);
      const rub = brushing ? 0.09 + 0.11 * Math.abs(Math.sin(seconds * 19)) : 0;
      scrub.gain.gain.setTargetAtTime(rub * brushing, now, 0.02);
    },
    still() { this.running(0, 1, 0, 0); },
    knock(force) {
      if (!audio) return;
      const now = audio.currentTime;
      const loud = Math.min(2.4, 0.3 + force * 0.85);
      for (const [f, share, last] of [[410, 1, 0.09], [905, 0.6, 0.16], [1630, 0.35, 0.22], [2710, 0.16, 0.12]]) {
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        tone.frequency.value = f * (1 + force * 0.02);
        gain.gain.setValueAtTime(loud * share * 0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + last * (1 + force * 0.5));
        tone.connect(gain).connect(master);
        tone.start(now);
        tone.stop(now + 0.6);
      }
      burst(1200, 0.03, loud * 0.5);
    },
    pant(tired) { burst(1500 + tired * 500, 0.2, 0.16 + tired * 0.34); },
    tick() { burst(2600, 0.018, 0.12); },
    crackle() { burst(4200 + Math.random() * 2500, 0.02, 0.05); },
    card() { burst(520, 0.09, 2.6); burst(1900, 0.03, 0.9); },
  };

  function burst(frequency, seconds, loud) {
    if (!audio) return;
    const now = audio.currentTime;
    const source = audio.createBufferSource();
    source.buffer = hiss;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(loud, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    source.connect(filter).connect(gain).connect(master);
    source.start(now, Math.random());
    source.stop(now + seconds + 0.02);
  }
}

function noise(audio, seconds) {
  const buffer = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate);
  const data = buffer.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    brown = (brown + 0.12 * white) / 1.06;
    data[i] = white * 0.4 + brown * 1.4;
  }
  return buffer;
}
