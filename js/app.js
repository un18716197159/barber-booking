{
  const S = window.SHOP;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const KEY = 'bladeroom-bookings';
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const hm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const money = n => `${n.toLocaleString('nb-NO')} ${S.currency}`;
  const staff = S.barbers.filter(b => b.id !== 'any');

  let mine = [];
  try { mine = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) {} };

  // Sample bookings so the calendar looks like a real, busy shop.
  // Same date + barber always gives the same pattern.
  const seeded = (date, barber) => {
    let h = 0;
    for (const c of date + barber) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const out = new Set();
    const [o, c] = S.hours[parse(date).getDay()] || [0, 0];
    for (let m = o * 60; m < c * 60; m += S.slotMinutes) {
      h = (h * 1103515245 + 12345) >>> 0;
      if ((h >> 16) % 100 < 38) out.add(m);
    }
    return out;
  };
  const busy = (date, barber) => {
    const set = seeded(date, barber);
    for (const b of mine) if (b.date === date && b.barber === barber) {
      for (let m = b.start; m < b.start + b.min; m += S.slotMinutes) set.add(m);
    }
    return set;
  };
  const fits = (date, barber, start, len) => {
    const set = busy(date, barber);
    const close = (S.hours[parse(date).getDay()] || [0, 0])[1] * 60;
    if (start + len > close) return false;
    for (let m = start; m < start + len; m += S.slotMinutes) if (set.has(m)) return false;
    return true;
  };

  const st = { step: 0, svc: null, barber: null, date: null, time: null };
  const svc = () => S.services.find(s => s.id === st.svc);
  const bar = id => S.barbers.find(b => b.id === id);

  // Static sections
  $('menu').innerHTML = S.services.map(s => `
    <div class="row"><div><b>${esc(s.name)}</b><span>${esc(s.text)} · ${s.min} min</span></div><em>${money(s.price)}</em></div>`).join('');
  $('team-list').innerHTML = staff.map(b => `
    <div class="mate"><div class="face" style="--c:${b.color}">${esc(b.name[0])}</div><h3>${esc(b.name)}</h3><p>${esc(b.role)}</p>
    <button class="btn line sm" type="button" data-with="${b.id}">Book with ${esc(b.name)}</button></div>`).join('');
  $('hours').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => {
    const h = S.hours[d];
    return `<tr><th>${S.days[d]}</th><td>${h ? `${pad(h[0])}:00 – ${pad(h[1])}:00` : 'Closed'}</td></tr>`;
  }).join('');

  // Booking widget
  const next14 = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; })
    .filter(d => S.hours[d.getDay()]);

  const draw = () => {
    $('services').innerHTML = S.services.map(s => `
      <button type="button" class="opt${st.svc === s.id ? ' on' : ''}" data-svc="${s.id}" aria-pressed="${st.svc === s.id}">
        <b>${esc(s.name)}</b><span>${s.min} min</span><em>${money(s.price)}</em></button>`).join('');
    $('barbers').innerHTML = S.barbers.map(b => `
      <button type="button" class="opt${st.barber === b.id ? ' on' : ''}" data-bar="${b.id}" aria-pressed="${st.barber === b.id}">
        <i class="face" style="--c:${b.color}">${b.id === 'any' ? '★' : esc(b.name[0])}</i><b>${esc(b.name)}</b><span>${esc(b.role)}</span></button>`).join('');
    $('days').innerHTML = next14.map((d, i) => {
      const k = ymd(d);
      return `<button type="button" role="option" class="day${st.date === k ? ' on' : ''}" data-day="${k}" aria-selected="${st.date === k}">
        <small>${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : S.days[d.getDay()].slice(0, 3)}</small><b>${d.getDate()}</b><small>${d.toLocaleString('en', { month: 'short' })}</small></button>`;
    }).join('');
    drawSlots();
    // Stepper, panes, summary
    document.querySelectorAll('#stepper li').forEach((li, i) => { li.className = i < st.step ? 'did' : i === st.step ? 'on' : ''; });
    document.querySelectorAll('.pane').forEach(p => { p.hidden = +p.dataset.step !== st.step; });
    const s = svc();
    const parts = [];
    if (s) parts.push(`<b>${esc(s.name)}</b> ${money(s.price)}`);
    if (st.barber) parts.push(esc(bar(st.barber).name));
    if (st.date && st.time != null) parts.push(`${parse(st.date).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' })}, ${hm(st.time)}`);
    $('sum-text').innerHTML = parts.join(' · ') || 'Nothing picked yet';
    const ok = [st.svc, st.barber, st.time != null][st.step];
    $('next').hidden = st.step >= 3;
    $('next').disabled = !ok;
    $('back').hidden = st.step === 0 || st.step === 4;
    $('sum').hidden = st.step === 4;
  };

  // Does this day still have a free time for the picked service and barber?
  const hasFree = date => {
    const s = svc(); if (!s) return true;
    const [o, c] = S.hours[parse(date).getDay()];
    const now = new Date(), nowM = date === ymd(now) ? now.getHours() * 60 + now.getMinutes() : -1;
    const who = !st.barber || st.barber === 'any' ? staff.map(b => b.id) : [st.barber];
    for (let m = o * 60; m < c * 60; m += S.slotMinutes) if (m > nowM && who.some(b => fits(date, b, m, s.min))) return true;
    return false;
  };

  const drawSlots = () => {
    if (!st.date) { $('slots').innerHTML = '<p class="hint">Choose a day to see free times.</p>'; return; }
    const s = svc(); if (!s) return;
    const [o, c] = S.hours[parse(st.date).getDay()];
    const now = new Date(), today = st.date === ymd(now), nowM = now.getHours() * 60 + now.getMinutes();
    const who = st.barber === 'any' ? staff.map(b => b.id) : [st.barber];
    let html = '', free = 0;
    for (let m = o * 60; m < c * 60; m += S.slotMinutes) {
      const okay = !(today && m <= nowM) && who.some(b => fits(st.date, b, m, s.min));
      if (okay) free++;
      html += `<button type="button" class="slot${st.time === m ? ' on' : ''}" data-time="${m}" ${okay ? '' : 'disabled'}>${hm(m)}</button>`;
    }
    $('slots').innerHTML = free ? html : '<p class="hint">Fully booked this day. Try another day or another barber.</p>';
  };

  document.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.svc) { st.svc = t.dataset.svc; st.time = null; draw(); }
    else if (t.dataset.bar) { st.barber = t.dataset.bar; st.time = null; draw(); }
    else if (t.dataset.day) { st.date = t.dataset.day; st.time = null; draw(); }
    else if (t.dataset.time) { st.time = +t.dataset.time; draw(); }
    else if (t.dataset.with) {
      st.barber = t.dataset.with; st.time = null; st.step = st.svc ? 2 : 0;
      if (!st.date || !hasFree(st.date)) st.date = ymd(next14.find(d => hasFree(ymd(d))) || next14[0]);
      draw(); $('book').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    else if (t.dataset.board) { boardDay = t.dataset.board; drawBoard(); }
  });
  $('next').addEventListener('click', () => {
    st.step++;
    if (st.step === 2 && (!st.date || !hasFree(st.date))) st.date = ymd(next14.find(d => hasFree(ymd(d))) || next14[0]);
    draw();
    if (st.step === 3) $('b-name').focus();
  });
  $('back').addEventListener('click', () => { st.step--; draw(); });

  $('who').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('b-name').value.trim(), phone = $('b-phone').value.trim();
    if (!name || phone.replace(/\D/g, '').length < 8) { $('err').textContent = 'Please add your name and a phone number we can text.'; return; }
    $('err').textContent = '';
    const s = svc();
    const barber = st.barber === 'any' ? staff.find(b => fits(st.date, b.id, st.time, s.min)).id : st.barber;
    const code = 'BR-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    mine.push({ code, date: st.date, start: st.time, min: s.min, svc: s.id, barber, name, phone, note: $('b-note').value.trim(), made: Date.now() });
    save();
    $('confirm').textContent = `${s.name} with ${bar(barber).name}, ${parse(st.date).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })} at ${hm(st.time)}. We'll text you a reminder the day before.`;
    $('code').textContent = code;
    st.step = 4; boardDay = st.date;
    e.target.reset();
    draw(); drawBoard();
  });
  $('again').addEventListener('click', () => { Object.assign(st, { step: 0, svc: null, barber: null, time: null }); draw(); });

  // Owner board
  let boardDay = ymd(next14[0]);
  const drawBoard = () => {
    const chips = next14.slice(0, 7).map(d => {
      const k = ymd(d), n = mine.filter(b => b.date === k).length;
      return `<button type="button" class="chip${k === boardDay ? ' on' : ''}" data-board="${k}">${d.toLocaleDateString('en', { weekday: 'short', day: 'numeric' })}${n ? ` <i>${n}</i>` : ''}</button>`;
    }).join('');
    const [o, c] = S.hours[parse(boardDay).getDay()];
    const rows = [];
    let total = 0, booked = 0;
    for (let m = o * 60; m < c * 60; m += S.slotMinutes) {
      rows.push(`<tr><th>${hm(m)}</th>${staff.map(b => {
        total++;
        const own = mine.find(x => x.date === boardDay && x.barber === b.id && m >= x.start && m < x.start + x.min);
        if (own) { booked++; return m === own.start ? `<td class="you">${esc(own.name)}<small>${esc(S.services.find(s => s.id === own.svc).name)} · ${esc(own.code)}</small></td>` : '<td class="you cont"></td>'; }
        if (seeded(boardDay, b.id).has(m)) { booked++; return '<td class="taken">Booked</td>'; }
        return '<td></td>';
      }).join('')}</tr>`);
    }
    const pct = Math.round(booked / total * 100);
    $('board').innerHTML = `
      <div class="chips">${chips}</div>
      <div class="load"><span>Chairs filled ${pct}%</span><div class="bar"><i style="width:${pct}%"></i></div></div>
      <div class="scroll"><table class="grid"><thead><tr><th></th>${staff.map(b => `<th><i class="dot" style="--c:${b.color}"></i>${esc(b.name)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  };
  $('clear').addEventListener('click', () => { mine = []; save(); draw(); drawBoard(); });

  draw(); drawBoard();
}
