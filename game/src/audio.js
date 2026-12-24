// audio.js — all sound is synthesised with WebAudio: footsteps, water,
// cart wheels, wind that rises with altitude, and the beacon chime.
// No audio files, no network. Sound starts on the first key press, as
// browsers require a user gesture before an AudioContext may run.

export function createAudio() {
  let ctx = null;
  let windGain = null;
  let windOsc = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return false;
    }
    // A soft looping wind: filtered noise, gain follows altitude in update().
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    windGain = ctx.createGain();
    windGain.gain.value = 0.012;
    src.connect(filter).connect(windGain).connect(ctx.destination);
    src.start();
    windOsc = filter;
    return true;
  }

  function blip(freq, seconds, type = 'sine', gainValue = 0.08, when = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    footstep(inBoat, inCart) {
      if (!ctx) return;
      if (inBoat) blip(140 + Math.random() * 40, 0.12, 'sine', 0.03);
      else if (inCart) blip(90 + Math.random() * 30, 0.07, 'square', 0.02);
      else blip(200 + Math.random() * 60, 0.05, 'triangle', 0.025);
    },
    beaconChime() {
      blip(660, 0.5, 'sine', 0.09);
      blip(880, 0.6, 'sine', 0.09, 0.12);
      blip(1320, 0.8, 'sine', 0.07, 0.24);
    },
    shrineFound() {
      blip(523, 0.3, 'sine', 0.06);
      blip(784, 0.4, 'sine', 0.06, 0.1);
    },
    board() {
      blip(320, 0.12, 'triangle', 0.06);
      blip(240, 0.14, 'triangle', 0.05, 0.08);
    },
    sting(win) {
      if (win) {
        blip(523, 0.4, 'sine', 0.09);
        blip(659, 0.4, 'sine', 0.09, 0.14);
        blip(784, 0.7, 'sine', 0.1, 0.28);
      } else {
        blip(392, 0.5, 'sine', 0.08);
        blip(311, 0.8, 'sine', 0.08, 0.2);
      }
    },
    update(altitude01) {
      if (windGain && ctx) {
        windGain.gain.value = 0.012 + altitude01 * 0.05;
        windOsc.frequency.value = 480 + altitude01 * 500;
      }
    },
  };
}
