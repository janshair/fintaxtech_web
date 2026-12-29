// Camera noises, made from filtered noise when they're needed. Off until the
// visitor turns them on, so nothing is downloaded and nothing plays by itself.
let context: AudioContext | undefined;
let on = false;

function tap(at: number, length: number, pitch: number, volume: number, q = 1.2) {
  const c = context!;
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / data.length);
  const source = c.createBufferSource(),
    filter = c.createBiquadFilter(),
    gain = c.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = pitch;
  filter.Q.value = q;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(c.destination);
  source.start(c.currentTime + at);
}
const noises = {
  shutter: () => (
    tap(0, 0.035, 2600, 0.5),
    tap(0.055, 0.06, 1300, 0.42),
    tap(0.06, 0.09, 260, 0.5, 2)
  ),
  mount: () => (
    tap(0, 0.03, 900, 0.32),
    tap(0.045, 0.028, 3200, 0.5, 3),
    tap(0.047, 0.08, 340, 0.45, 2)
  ),
  twist: () => [0, 0.07, 0.13].forEach((t) => tap(t, 0.018, 1900, 0.13, 3)),
  stop: () => tap(0, 0.014, 3600, 0.14, 4),
};
export function play(name: keyof typeof noises) {
  if (!on || !context || document.hidden) return;
  noises[name]();
}
export function bindSound(buttons: HTMLButtonElement[]) {
  for (const button of buttons)
    button.addEventListener('click', () => {
      on = !on;
      if (on) {
        context ??= new AudioContext();
        void context.resume();
        play('shutter');
      }
      for (const b of buttons) {
        b.setAttribute('aria-pressed', String(on));
        b.querySelector('[data-sound-word]')!.textContent = on ? 'on' : 'off';
      }
    });
}
