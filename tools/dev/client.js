import Stats from 'stats.js';
import { Howl } from 'howler';
import { init } from '@sentry/browser';

const stats = new Stats();
stats.dom.style.left = 'auto';
stats.dom.style.right = '0';
document.body.appendChild(stats.dom);
const sounds = new Map();
function adjust(settings) {
  for (const { sound, gain } of sounds.values()) {
    sound.mute(!settings.sfx);
    sound.volume(0.55 * gain * Math.max(0, Math.min(1, settings.vol)));
  }
}
function clip(name, settings, gain) {
  if (!sounds.has(name)) {
    sounds.set(name, { gain, sound: new Howl({ src: ['assets/sfx/' + name + '.mp3'] }) });
  }
  const { sound } = sounds.get(name);
  if (sound.state() !== 'loaded') return false;
  adjust(settings);
  return sound.play() != null;
}
window.townDev = { stats, clip, adjust };
if (DEV_DSN) init({
  dsn: DEV_DSN, environment: 'development', sendDefaultPii: false,
  maxBreadcrumbs: 0, tracesSampleRate: 0
});
