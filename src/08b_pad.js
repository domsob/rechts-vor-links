// ---------------------------------------------------------------- Controller: Fahren und alle Menüs
// Belegung wie bei Xbox: 0 A, 1 B, 2 X, 3 Y, 4/5 LB RB, 6/7 LT RT, 8 Zurück, 9 Start, 12-15 Steuerkreuz, Achsen 0/1 links, 2/3 rechts
const Pad = {
  on: false, was: [], rep: 0, dir: '', key: null, gas: 0, brake: 0, steer: 0, hand: false,
  get() { if (!navigator.getGamepads) return null; const L = [...navigator.getGamepads()].filter(g => g && g.connected && g.axes.length >= 2 && g.buttons.length >= 8); return L.find(g => g.mapping === 'standard' && g.timestamp === Math.max(...L.filter(o => o.mapping === 'standard').map(o => o.timestamp))) || L[0] || null; },
  axis(v, dead = .14) { const a = Math.abs(v || 0); return a < dead ? 0 : Math.sign(v) * (a - dead) / (1 - dead); },
  items() { const L = layers.filter(l => l !== 'hud' && $(l).classList.contains('on')).pop(); return L ? [...$(L).querySelectorAll('button,input')].filter(b => b.offsetParent && !b.disabled) : []; },
  id(b) { return b.id ? '#' + b.id : [...b.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${a.value}"]`).join('') || null; },
  focus(b) { if (!b) return; document.querySelectorAll('.pf').forEach(o => o.classList.remove('pf')); b.classList.add('pf'); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); this.key = this.id(b); },
  current(L) { const a = document.activeElement; if (L.includes(a)) return a; let b = null; try { b = this.key && L.find(o => o.matches(this.key)); } catch (e) { } return b || null; },
  first(L) { return L.find(b => ['sG', 'eN', 'oW', 'bOk', 'bGarage'].includes(b.id)) || L.find(b => b.getAttribute('aria-pressed') === 'true') || L[0]; },
  move(dx, dy) { // zum nächsten Knopf in dieser Richtung
    const L = this.items(), c = this.current(L); if (!c) { this.focus(this.first(L)); return; } const r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let best = null, bq = 1e9;
    for (const b of L) { if (b === c) continue; const q = b.getBoundingClientRect(), f = dx ? (dx > 0 ? q.left + 2 >= r.right : q.right - 2 <= r.left) : (dy > 0 ? q.top + 2 >= r.bottom : q.bottom - 2 <= r.top); if (!f) continue; const gx = Math.max(0, q.left - r.right, r.left - q.right), gy = Math.max(0, q.top - r.bottom, r.top - q.bottom), bx = q.left + q.width / 2, by = q.top + q.height / 2; const s = dx ? gx + gy * 4 + Math.abs(by - y) * .5 : gy + gx * 4 + Math.abs(bx - x) * .3; if (s < bq) { bq = s; best = b; } }
    if (best) this.focus(best);
  },
  press() { const L = this.items(), c = this.current(L); if (!c) { this.focus(this.first(L)); return; } this.key = this.id(c); c.click(); requestAnimationFrame(() => { const M = this.items(); this.focus(this.current(M) || this.first(M)); }); },
  back() { const s = Game.state; if (s === 'pause') resume(); else if (s === 'start') $('sB')?.click(); else if (s === 'garage') { Snd.click(); toTitle(); } },
  update(dt) {
    const g = this.get(); if (!g) { if (this.on) { this.on = false; this.gas = this.brake = this.steer = 0; this.hand = false; if (Game.state === 'garage' && this.lifting) Garage.dir = 0; if (Game.state === 'drive') pause(); } return; }
    if (!this.on) { this.on = true; this.was = g.buttons.map(b => b.pressed); document.body.classList.add('pad'); }
    const b = i => g.buttons[i] ? g.buttons[i].value || +g.buttons[i].pressed : 0, dn = i => { const p = !!(g.buttons[i] && g.buttons[i].pressed), r = p && !this.was[i]; this.was[i] = p; return r; }, E = Array.from({ length: 16 }, (_, i) => dn(i)), s = Game.state, lx = this.axis(g.axes[0]), rx = this.axis(g.axes[2]), ry = this.axis(g.axes[3]);
    if (E.some(Boolean)) Snd.init(); const flat = b(14) - b(15); this.steer = flat || -lx * Math.abs(lx); this.gas = b(7) > .06 ? b(7) : 0; this.brake = b(6) > .06 ? b(6) : 0; this.hand = b(0) > .5;
    if (s === 'drive') { if (s !== this.last) this.wait = this.hand; if (!this.hand) this.wait = false; if (this.wait) this.hand = false; this.last = s; if (E[4]) setBlink('l'); if (E[5]) setBlink('r'); if (E[2]) Snd.horn(Game.cfg.horn); if (E[3]) { Game.camMode = (Game.camMode + 1) % 3; camSnap = true; } if (E[8]) backToRoad(); if (E[9]) pause(); if (rx) { Game.look = damp(Game.look, -rx * 2.4, 7, dt); this.looking = true; } if (this.looking) Game.lookH = !!rx || !!drag; if (!rx) this.looking = false; return; }
    if (this.last !== s) { this.last = s; this.key = null; }
    if (s === 'police') { if (E[0] || E[9]) Game.policeOk(); return; }
    if (s === 'leave') return; if (s === 'title' || s === 'garage') { if (rx) Garage.yawT -= rx * dt * 2.6; if (ry) Garage.pitchU = clamp((Garage.pitchU ?? Garage.pitch) + ry * dt * .9, -.12, .75); }
    if (s === 'garage') { const l = this.gas - this.brake; if (l) { Garage.auto = null; Garage.dir = Math.sign(l); this.lifting = true; } else if (this.lifting) { Garage.dir = 0; this.lifting = false; } if (E[4] || E[5]) { const K = Object.keys(TABS), t = K[(K.indexOf(tab) + (E[5] ? 1 : K.length - 1)) % K.length]; $('tabs').querySelector(`[data-t="${t}"]`).click(); this.focus($('opts').querySelector('[aria-pressed="true"]') || $('opts').querySelector('button,input')); } if (E[3]) { $('bDice').click(); } if (E[9]) { openStart(); return; } }
    if (E[9] && s === 'pause') { resume(); return; } if (E[0]) { this.press(); return; } if (E[1]) { this.back(); return; }
    const ly = this.axis(g.axes[1], .5), hx = this.axis(g.axes[0], .5), d = b(12) || ly < 0 ? 'u' : b(13) || ly > 0 ? 'd' : b(14) || hx < 0 ? 'l' : b(15) || hx > 0 ? 'r' : ''; if (d !== this.dir) { this.dir = d; this.rep = .4; if (d) this.go(d); } else if (d && (this.rep -= dt) < 0) { this.rep = .13; this.go(d); }
  },
  go(d) { this.move(d === 'l' ? -1 : d === 'r' ? 1 : 0, d === 'u' ? -1 : d === 'd' ? 1 : 0); },
};
const PADKEYS = [['RT und LT', 'Gas und Bremse'], ['Linker Stick', 'Lenken'], ['LB und RB', 'Blinker links, rechts'], ['Rechter Stick', 'Umsehen'], ['A', 'Handbremse, im Menü OK'], ['X', 'Hupe'], ['Y', 'Kamera'], ['Zurück', 'Auf die Straße stellen'], ['Start', 'Pause']];
