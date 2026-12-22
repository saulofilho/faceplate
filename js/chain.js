// Finds the first thing along the signal path that keeps the page silent. Pure, so it can be tested.
export function silentBecause(get, running) {
  if (!running) return { text: 'Sound is off.', panel: null };
  if (!get('receiver.power')) return { text: 'POWER is off on the Receiver.', panel: 'receiver' };
  if (get('receiver.volume') < 0.02) return { text: 'VOLUME is all the way down on the Receiver.', panel: 'receiver' };
  if (get('receiver.source') === 1) return null; // the tuner always makes something, even if only noise
  if (get('console.master') < 0.02) return { text: 'The master fader is down on the Console.', panel: 'console' };
  const open = c => !get(`console.${c}.mute`) && get(`console.${c}.level`) >= 0.02;
  const loop = get('console.play') && ['drums', 'bass', 'keys'].some(open);
  if (loop || (open('voice') && get('voice.level') >= 0.02)) return null;
  if (open('voice')) return { text: 'LEVEL is down on the Voice, and nothing else is playing.', panel: 'voice' };
  return { text: get('console.play') ? 'Every channel is muted or down on the Console.' : 'The VOICE channel is closed on the Console, and PLAY is off.', panel: 'console' };
}
