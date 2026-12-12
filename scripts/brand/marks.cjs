// Three logo marks on a 64x64 grid. Pure shapes, no fonts.
const B = '#1d53f1', D = '#151f56', O = '#f97316';
const tile = (inner, bg = `url(#g)`) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3373fc"/><stop offset="1" stop-color="#163fde"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="${bg}"/>${inner}</svg>`;
// A "Lingkaran" - six people around a centre: community, for everyone
const ring = () => { let s = ''; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; s += `<circle cx="${(32 + 17 * Math.cos(a)).toFixed(2)}" cy="${(32 + 17 * Math.sin(a)).toFixed(2)}" r="5.2" fill="#fff"/>`; } return s + `<circle cx="32" cy="32" r="6.5" fill="${O}"/>`; };
// B "Gerai" - a market stall: scalloped awning over an open counter
const stall = `<path d="M15 13h34l5 9H10z" fill="#fff" opacity=".9"/><rect x="10" y="22" width="44" height="5" fill="#fff"/><circle cx="17.33" cy="27" r="7.33" fill="#fff"/><circle cx="32" cy="27" r="7.33" fill="#fff"/><circle cx="46.67" cy="27" r="7.33" fill="#fff"/><path d="M15 34.5v13.5a4 4 0 0 0 4 4h26a4 4 0 0 0 4-4V34.5" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><circle cx="32" cy="44" r="3.6" fill="${O}"/>`;
// C "Lo" monogram - bold L whose foot carries an O: the world (loka) held by the community
const lo = `<path d="M17 13h9v29h0a0 0 0 0 0 0 0H26v0" fill="none"/><rect x="15" y="12" width="9.5" height="40" rx="4.75" fill="#fff"/><rect x="15" y="42.5" width="20" height="9.5" rx="4.75" fill="#fff"/><circle cx="41.5" cy="34" r="9.6" fill="none" stroke="#fff" stroke-width="7"/><circle cx="41.5" cy="34" r="3.4" fill="${O}"/>`;
module.exports = { A: tile(ring()), B: tile(stall), C: tile(lo), names: { A: 'Lingkaran (community circle)', B: 'Gerai (market stall)', C: '“Lo” monogram' } };
