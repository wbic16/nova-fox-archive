// ---------- music core: the realm loops' pure heart (MW-1/MW-2) ----------
// The wiring design of record is MUSIC-WIRING-DESIGN.md (EE 1323)
// §1-§3. This module is pure — no DOM, no Audio, no storage, no
// clock, no network — exactly like feedback.js / shiplog.js, and
// tests drive it directly. It holds the music core: the bus and
// duck figures, the crossfades, the state machine's total order
// (BASE/TRANSIT/FIGHT, priority FIGHT > TRANSIT > BASE), the realm
// track map, and the bar math. The game glue (game3.js) owns the
// audio engine — the bus, the duck, the slots, the buffers, the
// beats — and the musicState() probe surface; it consumes this
// module exactly as it consumes the other pure modules.
//
// Modularization Step 1 (EE 1624): extracted from game3.js, the
// block between the MUSIC-CORE-BEGIN / MUSIC-CORE-END markers
// below, byte-for-byte apart from the header above and the
// `export ` prefixes; the markers ride along as this module's
// seam of record.

// MUSIC-CORE-BEGIN — pure helpers; test3.mjs extracts this block
// verbatim and pins the values, so keep it free of DOM/Audio refs.
export const MUSIC_BUS_GAIN = 0.20;       // §1.1: nominal bus, re sfx.master
export const MUSIC_DUCK_DB = -9;          // §1.3: narration duck depth
export const MUSIC_DUCK_ATTACK_S = 0.12;  // §1.3 duck attack
export const MUSIC_DUCK_RELEASE_S = 0.7;  // §1.3 duck release
export const MUSIC_XFADE_S = 2.5;         // §1.2 realm crossfade, equal-power
export const MUSIC_TRANSIT_XFADE_S = 1.2; // §2.5 transit entry/abort crossfade
export const MUSIC_SUSTAIN_DB = -6;       // §1.4/D-6 sustain level, unloaded realm
export const MUSIC_TRACK_BY_REALM = {
  nova: "01-nova-prime.ogg", ashfall: "02-ashfall-haven.ogg",
  "ni-knight": "03-ni-knight.ogg", logos: "04-logos-prime.ogg",
  elven: "05-elven-path.ogg", orchid: "06-orchid-flow.ogg",
  halycon: "07-halycon-vector.ogg", delta: "08-delta-wood.ogg",
  willow: "09-best-willow.ogg", plain: "10-plain-view.ogg",
};
export const MUSIC_FIGHT_FILE = "11-monster-fight.ogg";
export const MUSIC_TRANSIT_FILE = "12-rift-traversal.ogg";
export function musicTrackForRealm(realmId) {
  return Object.prototype.hasOwnProperty.call(MUSIC_TRACK_BY_REALM, realmId)
    ? MUSIC_TRACK_BY_REALM[realmId] : null; // Trust Fall: no track (D-2)
}
export function musicResolveState(fight, transit) {
  if (fight) return "FIGHT";       // §3 total order: FIGHT > TRANSIT > BASE
  if (transit) return "TRANSIT";
  return "BASE";
}
export function musicDuckDbFor(narrationActive) {
  return narrationActive ? MUSIC_DUCK_DB : 0;
}
export function musicBusGainFor(settingsMusic) {
  const m = (typeof settingsMusic === "number" && isFinite(settingsMusic))
    ? settingsMusic : 1;
  return MUSIC_BUS_GAIN * m;       // §1.1/D-3: SETTINGS.music rides the bus
}
export function musicDbToGain(db) { return Math.pow(10, db / 20); }
// MW-3 port addition: bar math for music.barGrid() — bars are 4
// beats at the playing track's tempo (track 11: 2.61 s at 92 BPM).
export function musicBarPhase(tempoBpm, elapsedS) {
  const barS = (4 * 60) / tempoBpm;
  const idx = Math.floor(elapsedS / barS);
  const phaseS = elapsedS - idx * barS;
  return { barSeconds: barS, barIndex: idx, phaseS, nextBarInS: barS - phaseS };
}
export function musicStem(file) { return file ? file.replace(/\.ogg$/, "") : null; }
// MUSIC-CORE-END
