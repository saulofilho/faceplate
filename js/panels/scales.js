// How a control's position (0 to 1) becomes a real value, and how that value reads.
export const lin = (a, b) => v => a + (b - a) * v;
export const exp = (a, b) => v => a * Math.pow(b / a, v);
export const hz = n => n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)} kHz` : `${n < 10 ? n.toFixed(1) : Math.round(n)} Hz`;
export const pct = n => `${Math.round(n * 100)}%`;
export const ms = n => n >= 1 ? `${n.toFixed(1)} s` : `${Math.round(n * 1000)} ms`;
export const db = n => `${n > 0.05 ? '+' : ''}${n.toFixed(1)} dB`;
export const side = n => Math.abs(n) < 0.04 ? 'centre' : `${Math.round(Math.abs(n) * 100)}% ${n < 0 ? 'left' : 'right'}`;
// a fader's 0.8 is unity gain, as printed on most consoles
export const fader = v => Math.pow(v / 0.8, 2);
export const faderDb = n => n < 0.0005 ? 'off' : db(20 * Math.log10(n));
