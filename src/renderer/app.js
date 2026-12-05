'use strict';
(() => {
  const { loadDatabase, columns: C, search: S, cm, scout, pls, writers } = window.CM;
  const api = window.api;
  const ROW_H = 18;

  const state = {
    db: null, rows: [], gameName: '', sortCol: -1, sortDir: 1, cols: [], settings: {}, selected: -1,
    criteria: S.defaultCriteria(), midText: '',
  };

  const $ = (id) => document.getElementById(id);
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    }
    for (const kid of kids.flat()) if (kid != null) e.append(kid.nodeType ? kid : document.createTextNode(kid));
    return e;
  }
  const tick = () => new Promise((r) => setTimeout(r, 0));

  // ------------------------------------------------------------------ status bar
  function setStatus({ left, mid, right }) {
    if (left !== undefined) $('stLeft').textContent = left;
    if (mid !== undefined) { $('stMidText').textContent = mid; state.midText = mid; }
    if (right !== undefined) $('stRight').textContent = right;
  }
  function showGauge(on) { $('gauge').hidden = !on; $('stMidText').style.visibility = on ? 'hidden' : 'visible'; if (!on) $('gaugeBar').style.width = '0'; }
  const setProgress = (p) => { $('gaugeBar').style.width = p + '%'; };
  function updateMenuState() { api.setState({ hasDb: !!state.db, hasResults: state.rows.length > 0 }); $('tbSave').disabled = state.rows.length === 0; $('tbPSearch').disabled = $('tbTSearch').disabled = !state.db; }

  // ------------------------------------------------------------------ columns
  function defaultColState() { return C.INITIAL_COLUMNS.map((id) => ({ id, width: Math.round(C.defs[id][2] * 1.15) })); }
  function persistColumns() { api.setSettings({ columns: state.cols }); }

  function totalWidth() { return state.cols.reduce((a, c) => a + c.width, 0); }
  const isRight = (id) => C.defs[id][1] !== 1;

  function renderHeader() {
    const h = $('gridHeader');
    h.textContent = '';
    state.cols.forEach((c, idx) => {
      const cell = el('div', { class: 'hcell' + (isRight(c.id) ? ' right' : ''), draggable: true, title: C.defs[c.id][0] }, C.defs[c.id][0]);
      cell.style.width = c.width + 'px';
      if (state.sortCol === c.id) cell.append(el('span', { class: 'arrow', text: state.sortDir === 1 ? '▲' : '▼' }));
      const grip = el('div', { class: 'grip' });
      grip.addEventListener('mousedown', (ev) => startResize(ev, idx));
      grip.addEventListener('click', (ev) => ev.stopPropagation());
      grip.addEventListener('dragstart', (ev) => ev.preventDefault());
      cell.append(grip);
      cell.addEventListener('click', () => sortBy(c.id));
      cell.addEventListener('dragstart', (ev) => { ev.dataTransfer.setData('text/plain', String(idx)); });
      cell.addEventListener('dragover', (ev) => { ev.preventDefault(); cell.classList.add('dropTarget'); });
      cell.addEventListener('dragleave', () => cell.classList.remove('dropTarget'));
      cell.addEventListener('drop', (ev) => {
        ev.preventDefault(); cell.classList.remove('dropTarget');
        const from = Number(ev.dataTransfer.getData('text/plain'));
        if (Number.isNaN(from) || from === idx) return;
        const [m] = state.cols.splice(from, 1);
        state.cols.splice(idx, 0, m);
        persistColumns(); renderHeader(); renderRows(true);
      });
      h.append(cell);
    });
    $('gridBody').style.width = totalWidth() + 'px';
  }

  function startResize(ev, idx) {
    ev.preventDefault(); ev.stopPropagation();
    const startX = ev.clientX, startW = state.cols[idx].width;
    const move = (e) => {
      state.cols[idx].width = Math.max(24, startW + e.clientX - startX);
      const cell = $('gridHeader').children[idx];
      cell.style.width = state.cols[idx].width + 'px';
      $('gridBody').style.width = totalWidth() + 'px';
      renderRows(true);
    };
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); persistColumns(); };
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
  }

  // ------------------------------------------------------------------ sorting
  function sortKey(col, s) {
    const gd = state.db.gameDate;
    switch (C.defs[col][1]) {
      case 0: return -C.getInt(col, s, gd);
      case 1: return C.getText(col, s, gd).toLowerCase();
      case 2: { const d = col === 14 ? (s.ClubJob ? s.DateExpiresClub : { day: 0, year: 0 }) : s.DateOfBirth; return d.year * 400 + d.day; }
      case 3: return -scout.scoutRatingDbl(s);
      default: return 0;
    }
  }
  function sortBy(col, keepDir) {
    if (!state.db) return;
    if (!keepDir) {
      if (state.sortCol !== col) { state.sortCol = col; state.sortDir = 1; }
      else state.sortDir = -state.sortDir;
    }
    const sel = state.selected >= 0 ? state.rows[state.selected] : null;
    const dec = state.rows.map((s, i) => ({ s, i, k: sortKey(col, s) }));
    const dir = state.sortDir;
    dec.sort((a, b) => (a.k < b.k ? -dir : a.k > b.k ? dir : a.i - b.i));
    state.rows = dec.map((d) => d.s);
    state.selected = sel ? state.rows.indexOf(sel) : -1;
    renderHeader(); renderRows(true);
  }

  // ------------------------------------------------------------------ virtual rows
  let lastFirst = -1, lastLast = -1;
  function renderRows(force) {
    const scroller = $('gridScroll');
    const body = $('gridBody');
    body.style.height = state.rows.length * ROW_H + 'px';
    const viewTop = scroller.scrollTop;
    const viewH = scroller.clientHeight;
    const first = Math.max(0, Math.floor(viewTop / ROW_H) - 5);
    const last = Math.min(state.rows.length - 1, Math.ceil((viewTop + viewH) / ROW_H) + 5);
    if (!force && first === lastFirst && last === lastLast) return;
    lastFirst = first; lastLast = last;
    const host = $('gridRows');
    host.style.top = first * ROW_H + 'px';
    const frag = document.createDocumentFragment();
    const gd = state.db ? state.db.gameDate : null;
    for (let i = first; i <= last; i++) {
      const s = state.rows[i];
      const row = el('div', { class: 'row' + (i === state.selected ? ' sel' : ''), 'data-i': i });
      for (const c of state.cols) {
        const cell = el('div', { class: 'cell' + (isRight(c.id) ? ' right' : '') }, C.getText(c.id, s, gd));
        cell.style.width = c.width + 'px';
        row.append(cell);
      }
      frag.append(row);
    }
    host.textContent = '';
    host.append(frag);
  }

  function select(i, scrollTo = true) {
    if (!state.rows.length) return;
    i = Math.max(0, Math.min(state.rows.length - 1, i));
    state.selected = i;
    if (scrollTo) {
      const sc = $('gridScroll');
      const top = i * ROW_H, bottom = top + ROW_H + 21;
      if (top < sc.scrollTop) sc.scrollTop = top;
      else if (bottom > sc.scrollTop + sc.clientHeight) sc.scrollTop = bottom - sc.clientHeight;
    }
    renderRows(true);
  }

  function setRows(rows) {
    state.rows = rows; state.selected = -1; lastFirst = lastLast = -1;
    if (state.sortCol >= 0 && state.db) sortBy(state.sortCol, true); else renderRows(true);
    $('gridScroll').scrollTop = 0;
    updateMenuState();
  }

  $('gridScroll').addEventListener('scroll', () => renderRows(false));
  window.addEventListener('resize', () => renderRows(true));
  $('gridRows').addEventListener('mousedown', (ev) => { const r = ev.target.closest('.row'); if (r) { select(Number(r.dataset.i), false); $('grid').focus(); } });
  $('gridRows').addEventListener('dblclick', (ev) => { const r = ev.target.closest('.row'); if (r) showPlayer(state.rows[Number(r.dataset.i)]); });
  let typeBuf = '', typeTimer = null;
  $('grid').addEventListener('keydown', (ev) => {
    const page = Math.floor($('gridScroll').clientHeight / ROW_H) - 1;
    const keys = { ArrowDown: 1, ArrowUp: -1, PageDown: page, PageUp: -page };
    if (keys[ev.key] !== undefined) { ev.preventDefault(); select((state.selected < 0 ? 0 : state.selected) + keys[ev.key]); }
    else if (ev.key === 'Home') { ev.preventDefault(); select(0); }
    else if (ev.key === 'End') { ev.preventDefault(); select(state.rows.length - 1); }
    else if (ev.key === 'Enter' && state.selected >= 0) showPlayer(state.rows[state.selected]);
    else if (ev.key.length === 1 && !ev.ctrlKey && !ev.altKey && !ev.metaKey && state.db) {
      typeBuf += ev.key.toLowerCase(); clearTimeout(typeTimer); typeTimer = setTimeout(() => { typeBuf = ''; }, 1000);
      const gd = state.db.gameDate;
      const idx = state.rows.findIndex((s) => C.getText(C.NAME, s, gd).toLowerCase().startsWith(typeBuf));
      if (idx >= 0) select(idx);
    }
  });

  // ------------------------------------------------------------------ dialogs
  function openDialog(title, body, buttons, { width, onClose } = {}) {
    const dlg = el('dialog', {});
    if (width) dlg.style.width = width + 'px';
    const btns = el('div', { class: 'dlgButtons' });
    for (const b of buttons) {
      btns.append(el('button', { class: 'btn' + (b.def ? ' def' : ''), type: 'button', onclick: () => { if (b.onClick && b.onClick() === false) return; if (!b.keepOpen) dlg.close(b.value || 'ok'); } }, b.label));
    }
    dlg.append(el('div', { class: 'dlgTitle', text: title }), el('div', { class: 'dlgBody' }, body), btns);
    dlg.addEventListener('close', () => { dlg.remove(); if (onClose) onClose(dlg.returnValue); });
    dlg.addEventListener('cancel', () => { dlg.returnValue = 'cancel'; });
    $('dialogHost').append(dlg);
    dlg.showModal();
    return dlg;
  }
  const alertBox = (message, type = 'info') => api.message({ type, message, title: 'CM Scout' });

  // ---- number range helper
  function range(label, min, max, [dMin, dMax], extra = {}) {
    const a = el('input', { type: 'number', min, max, value: dMin });
    const b = el('input', { type: 'number', min, max, value: dMax });
    const row = el('div', { class: 'frow' + (extra.tight ? ' tight' : '') }, el('label', { class: 'lbl', text: label }), a, '-', b);
    return { row, a, b, get: () => [clamp(a.value, min, max, dMin), clamp(b.value, min, max, dMax)], set: (v) => { a.value = v[0]; b.value = v[1]; } };
  }
  function clamp(v, min, max, def) { const n = parseInt(v, 10); return Number.isNaN(n) ? def : Math.max(min, Math.min(max, n)); }
  const check = (label) => { const i = el('input', { type: 'checkbox' }); return { i, row: el('label', {}, i, ' ' + label) }; };
  function select_(items) { const s = el('select', {}, el('option', { value: -1, text: '' }), items.map((t, i) => el('option', { value: i, text: t }))); return s; }

  // ---- Player search dialog
  let searchForm = null;
  function buildSearchForm() {
    const db = state.db;
    const F = {};
    // General
    F.name = el('input', { type: 'text' });
    F.age = range('Age:', 0, 100, [0, 0]);
    F.nation = select_(db.nations.map((n) => n.ShortName));
    F.eu = check('EU National');
    F.based = select_(db.nations.map((n) => n.ShortName));
    F.division = select_(db.divisions.map((d) => d.Name));
    const posDefs = [['goalkeeper', 'Goalkeeper'], ['defender', 'Defender'], ['midfielder', 'Midfielder'], ['attacker', 'Attacker'],
      ['sweeper', 'Sweeper'], ['defensiveMidfielder', 'Def. Midfielder'], ['attackingMidfielder', 'Att. Midfielder'],
      ['leftSide', 'Left Side'], ['central', 'Central'], ['rightSide', 'Right Side'], ['wingBack', 'Wing Back'], ['freeRole', 'Free Role']];
    F.pos = {}; for (const [k, l] of posDefs) F.pos[k] = check(l);
    F.ability = range('Ability:', 0, 200, [0, 200]); F.potential = range('Potential Ability:', 0, 200, [0, 200]); F.scout = range('Scout Rating:', 0, 100, [0, 100]);
    F.homeRep = range('Home Reputation', 0, 10000, [0, 10000]); F.currentRep = range('Current Reputation', 0, 10000, [0, 10000]);
    F.worldRep = range('World Reputation', 0, 10000, [0, 10000]); F.clubRep = range('Club Reputation', 0, 10000, [0, 10000]);
    // Contract
    F.contract = select_(S.CONTRACT_OPTIONS); F.bosman = check('Leaving On Bosman Ruling'); F.notArranged = check('Not Transfer Arranged');
    F.nonPromo = check('Non Promotion Release'); F.nonPromoA = check('Active');
    F.relegation = check('Relegation Release'); F.relegationA = check('Active');
    F.nonPlaying = check('Non Playing Release'); F.nonPlayingA = check('Active');
    F.minFee = check('Minimum Fee Release');
    F.releaseFee = range('Release Fee', 0, 2000000000, [0, 0]);
    F.transferStatus = select_(S.TRANSFER_STATUS_OPTIONS); F.squadStatus = select_(S.SQUAD_STATUS_OPTIONS);
    F.contractType = select_(S.CONTRACT_TYPE_OPTIONS);
    F.value = range('Value', 0, 2000000000, [0, 0]); F.wage = range('Wage', 0, 2000000000, [0, 0]);
    F.attrs = {}; for (const a of S.ATTRIBUTES) F.attrs[a[0]] = range(a[1] + ':', 0, 20, [0, 20]);

    const fs = (legend, ...kids) => el('fieldset', {}, el('legend', { text: legend }), kids);
    const lab = (t, w) => el('div', { class: 'frow' }, el('label', { class: 'lbl', text: t }), w);
    const general = el('div', { class: 'cols' },
      el('div', {},
        fs('General', lab('Name:', F.name), F.age.row, lab('Nation:', F.nation), el('div', { class: 'frow' }, F.eu.row), lab('Based:', F.based), lab('Division:', F.division)),
        fs('Positions', el('div', { class: 'posCols' },
          el('div', {}, ...['goalkeeper', 'defender', 'midfielder', 'attacker'].map((k) => F.pos[k].row), el('div', { class: 'posGap' }),
            ...['sweeper', 'defensiveMidfielder', 'attackingMidfielder'].map((k) => F.pos[k].row)),
          el('div', {}, ...['leftSide', 'central', 'rightSide'].map((k) => F.pos[k].row), el('label', { style: 'visibility:hidden;padding-bottom:4px' }, '\u00a0'), el('div', { class: 'posGap' }),
            ...['wingBack', 'freeRole'].map((k) => F.pos[k].row))))),
      el('div', {},
        fs('Ability', F.ability.row, F.potential.row, F.scout.row),
        fs('Reputation', F.homeRep.row, F.currentRep.row, F.worldRep.row, F.clubRep.row)));
    const contract = el('div', { class: 'cols' },
      el('div', {},
        fs('Contract', lab('Contract:', F.contract), F.bosman.row, el('div', {}, F.notArranged.row)),
        fs('Release Clauses', F.nonPromo.row, el('div', { class: 'sub' }, F.nonPromoA.row), F.relegation.row, el('div', { class: 'sub' }, F.relegationA.row),
          F.nonPlaying.row, el('div', { class: 'sub' }, F.nonPlayingA.row), el('div', {}, F.minFee.row), F.releaseFee.row)),
      el('div', {},
        fs('Status', lab('Transfer Status:', F.transferStatus), lab('Squad Status:', F.squadStatus)),
        fs('Contract Details', lab('Contract Type:', F.contractType), F.value.row, F.wage.row)));
    const attrTab = (n) => el('div', { class: 'attrGrid' }, S.ATTRIBUTES.filter((a) => a[4] === n).map((a) => F.attrs[a[0]].row));
    const panes = [['General', general], ['Contract', contract], ['Attributes 1', attrTab(1)], ['Attributes 2', attrTab(2)]];

    const tabs = el('div', { class: 'tabs' }); const paneHost = el('div', {});
    panes.forEach(([t, p], i) => {
      const tab = el('div', { class: 'tab' + (i === 0 ? ' active' : ''), text: t });
      p = el('div', { class: 'tabPane' + (i === 0 ? ' active' : '') }, p);
      tab.addEventListener('click', () => { tabs.querySelectorAll('.tab').forEach((x) => x.classList.remove('active')); paneHost.querySelectorAll('.tabPane').forEach((x) => x.classList.remove('active')); tab.classList.add('active'); p.classList.add('active'); });
      tabs.append(tab); paneHost.append(p);
    });

    const idx = (sel) => parseInt(sel.value, 10);
    F.read = () => {
      const c = S.defaultCriteria();
      c.name = F.name.value.trim(); c.age = F.age.get(); c.nation = idx(F.nation); c.euNational = F.eu.i.checked; c.based = idx(F.based); c.division = idx(F.division);
      for (const k of Object.keys(F.pos)) c.pos[k] = F.pos[k].i.checked;
      c.ability = F.ability.get(); c.potential = F.potential.get(); c.scoutRating = F.scout.get();
      c.homeRep = F.homeRep.get(); c.currentRep = F.currentRep.get(); c.worldRep = F.worldRep.get(); c.clubRep = F.clubRep.get();
      c.contract = idx(F.contract); c.bosman = F.bosman.i.checked; c.notTransferArranged = F.notArranged.i.checked;
      c.nonPromotion = { on: F.nonPromo.i.checked, active: F.nonPromoA.i.checked };
      c.relegation = { on: F.relegation.i.checked, active: F.relegationA.i.checked };
      c.nonPlaying = { on: F.nonPlaying.i.checked, active: F.nonPlayingA.i.checked };
      c.minimumFee = F.minFee.i.checked; c.releaseFee = F.releaseFee.get();
      c.transferStatus = idx(F.transferStatus); c.squadStatus = idx(F.squadStatus); c.contractType = idx(F.contractType);
      c.value = F.value.get(); c.wage = F.wage.get();
      for (const a of S.ATTRIBUTES) c.attrs[a[0]] = F.attrs[a[0]].get();
      return c;
    };
    F.write = (c) => {
      F.name.value = c.name; F.age.set(c.age); F.nation.value = c.nation; F.eu.i.checked = c.euNational; F.based.value = c.based; F.division.value = c.division;
      for (const k of Object.keys(F.pos)) F.pos[k].i.checked = !!c.pos[k];
      F.ability.set(c.ability); F.potential.set(c.potential); F.scout.set(c.scoutRating);
      F.homeRep.set(c.homeRep); F.currentRep.set(c.currentRep); F.worldRep.set(c.worldRep); F.clubRep.set(c.clubRep);
      F.contract.value = c.contract; F.bosman.i.checked = c.bosman; F.notArranged.i.checked = c.notTransferArranged;
      F.nonPromo.i.checked = c.nonPromotion.on; F.nonPromoA.i.checked = c.nonPromotion.active;
      F.relegation.i.checked = c.relegation.on; F.relegationA.i.checked = c.relegation.active;
      F.nonPlaying.i.checked = c.nonPlaying.on; F.nonPlayingA.i.checked = c.nonPlaying.active;
      F.minFee.i.checked = c.minimumFee; F.releaseFee.set(c.releaseFee);
      F.transferStatus.value = c.transferStatus; F.squadStatus.value = c.squadStatus; F.contractType.value = c.contractType;
      F.value.set(c.value); F.wage.set(c.wage);
      for (const a of S.ATTRIBUTES) F.attrs[a[0]].set(c.attrs[a[0]]);
    };
    F.root = el('div', {}, tabs, paneHost);
    return F;
  }

  function showPlayerSearch() {
    if (!state.db) return;
    if (!searchForm || searchForm.db !== state.db) { searchForm = buildSearchForm(); searchForm.db = state.db; searchForm.write(state.criteria); }
    const F = searchForm;
    openDialog('Player Search', F.root, [
      { label: 'OK', def: true, value: 'ok', onClick: () => { state.criteria = F.read(); } },
      { label: 'Cancel', value: 'cancel' },
      { label: 'Reset', keepOpen: true, onClick: () => { F.write(S.defaultCriteria()); } },
    ], { width: 700, onClose: (rv) => { if (rv === 'ok') runPlayerSearch(); } });
  }

  async function runPlayerSearch() {
    setStatus({ left: 'Clearing List' }); showGauge(true); setProgress(0);
    setRows([]);
    await tick();
    const rows = await S.searchPlayers(state.db, state.criteria, {
      yieldUI: true,
      onStatus: (t) => setStatus({ left: t }),
      onProgress: setProgress,
    });
    showGauge(false);
    setStatus({ left: state.gameName, mid: `${rows.length} Players Found.` });
    setRows(rows);
  }

  function showTeamSearch() {
    if (!state.db) return;
    const clubs = state.db.clubs.map((c, i) => ({ c, i })).sort((a, b) => a.c.ShortName.localeCompare(b.c.ShortName));
    const sel = el('select', { size: 12, style: 'width:100%;min-width:260px' }, clubs.map(({ c, i }) => el('option', { value: i, text: c.ShortName })));
    openDialog('Team Search', el('div', {}, el('div', { class: 'frow' }, 'Club:'), sel), [
      { label: 'OK', def: true, value: 'ok', onClick: () => (sel.value === '' ? false : undefined) },
      { label: 'Cancel', value: 'cancel' },
    ], { width: 340, onClose: (rv) => {
      if (rv !== 'ok' || sel.value === '') return;
      const club = state.db.clubs[Number(sel.value)];
      setStatus({ mid: `${club.ShortName}, Reputation: ${club.Reputation}` });
      setRows(club.Squad.filter((s) => s));
    } });
  }

  // ---- Preferences
  function showPreferences() {
    const s = state.settings;
    const gameDir = el('input', { type: 'text', value: s.gameDir || '' });
    const saveDir = el('input', { type: 'text', value: s.saveDir || '' });
    const browse = (inp) => el('button', { class: 'btn', type: 'button', style: 'min-width:30px', onclick: async () => { const d = await api.chooseDir(inp.value); if (d) inp.value = d; } }, '...');
    const interested = el('input', { type: 'checkbox' }); interested.checked = !!s.interested;
    const defCols = el('input', { type: 'checkbox' });
    const visible = new Set(state.cols.map((c) => c.id));
    const boxes = C.defs.map((d, id) => { const i = el('input', { type: 'checkbox' }); i.checked = visible.has(id); if (id === C.NAME) { i.checked = true; i.disabled = true; } return { id, i, row: el('label', {}, i, ' ' + d[0]) }; });
    const body = el('div', { style: 'width:470px' },
      el('div', { class: 'frow' }, el('label', { class: 'lbl', text: 'Game directory:' }), gameDir, browse(gameDir)),
      el('div', { class: 'frow' }, el('label', { class: 'lbl', text: 'Scout list directory:' }), saveDir, browse(saveDir)),
      el('div', { class: 'frow' }, el('label', {}, interested, ' Mark players as "interested" in saved scout lists (.pls)')),
      el('fieldset', {}, el('legend', { text: 'Columns' }), el('div', { class: 'colList' }, boxes.map((b) => b.row)),
        el('div', { class: 'frow' }, el('label', {}, defCols, ' Restore the default columns'))));
    openDialog('Preferences', body, [
      { label: 'OK', def: true, value: 'ok' }, { label: 'Cancel', value: 'cancel' },
    ], { onClose: async (rv) => {
      if (rv !== 'ok') return;
      const patch = { gameDir: gameDir.value, saveDir: saveDir.value, interested: interested.checked };
      if (defCols.checked) state.cols = C.DEFAULT_COLUMNS.map((id) => ({ id, width: C.defs[id][2] }));
      else {
        const keep = state.cols.filter((c) => boxes[c.id].i.checked);
        for (const b of boxes) if (b.i.checked && !keep.some((c) => c.id === b.id)) keep.push({ id: b.id, width: C.defs[b.id][2] });
        state.cols = keep;
      }
      patch.columns = state.cols;
      state.settings = await api.setSettings(patch);
      renderHeader(); renderRows(true);
    } });
  }

  // ---- Player details
  const money = (n) => '£' + Number(n).toLocaleString();
  function showPlayer(st) {
    if (!st || !st.Player) return;
    const gd = state.db.gameDate, p = st.Player;
    if (!p.scouted) scout.scoutPlayer(st);
    const nm = C.nameText(st);
    const full = `${st.FirstName ? st.FirstName.Name : ''} ${st.SecondName ? st.SecondName.Name : ''}`.trim();
    const head = (st.CommonName && st.CommonName.Name) ? st.CommonName.Name : full;
    let born = `Born ${cm.cmDateToString(st.DateOfBirth)} (Age ${cm.cmAge(gd, st.DateOfBirth)}). ${st.Nation ? st.Nation.Nationality : ''}`;
    if (st.IntApps > 0) born += ` (${st.IntApps} ${st.IntApps === 1 ? 'cap' : 'caps'}${st.IntGoals > 0 ? `/${st.IntGoals} ${st.IntGoals === 1 ? 'goal' : 'goals'}` : ''})`;
    born += '.';
    const kv = (k, v, cls) => el('div', { class: 'kv' }, el('span', { text: k }), el('b', { class: cls || '', text: String(v) }));
    const lvl = (v) => (v >= 15 ? 'v-high' : v <= 5 ? 'v-low' : '');
    const grp = (title, items) => el('div', { class: 'pBox' }, el('h4', { text: title }), items.map(([k, v]) => kv(k, v, lvl(v))));
    const technical = [['Corners', p.Corners], ['Crossing', p.Crossing], ['Dribbling', p.Dribbling], ['Finishing', p.Finishing], ['Handling', p.Handling],
      ['Heading', p.Heading], ['Long Shots', p.LongShots], ['Marking', p.Marking], ['One On Ones', p.OneOnOnes], ['Passing', p.Passing], ['Penalties', p.Penalties],
      ['Reflexes', p.Reflexes], ['Set Pieces', p.FreeKicks], ['Tackling', p.Tackling], ['Technique', p.Technique], ['Throw Ins', p.ThrowIns], ['Left Foot', p.LeftFoot], ['Right Foot', p.RightFoot]];
    const mental = [['Adaptability', st.Adaptability], ['Aggression', p.Aggression], ['Ambition', st.Ambition], ['Anticipation', p.Anticipation], ['Bravery', p.Bravery],
      ['Consistency', p.Consistency], ['Creativity', p.Vision], ['Decisions', p.Decisions], ['Determination', st.Determination], ['Dirtiness', p.Dirtiness], ['Flair', p.Flair],
      ['Important Matches', p.ImportantMatches], ['Influence', p.Leadership], ['Loyalty', st.Loyality], ['Off The Ball', p.Movement], ['Positioning', p.Positioning],
      ['Pressure', st.Pressure], ['Professionalism', st.Professionalism], ['Sportsmanship', st.Sportsmanship], ['Teamwork', p.Teamwork], ['Temperament', st.Temperament], ['Work Rate', p.WorkRate]];
    const physical = [['Acceleration', p.Acceleration], ['Agility', p.Agility], ['Balance', p.Balance], ['Injury Proneness', p.InjuryProneness], ['Jumping', p.Jumping],
      ['Natural Fitness', p.NaturalFitness], ['Pace', p.PlayerPace], ['Stamina', p.Stamina], ['Strength', p.Strength], ['Versatility', p.Versatility], ['Morale', p.PlayerMorale]];
    const ratings = el('div', { class: 'pBox' }, el('h4', { text: 'Ratings' }), kv('Ability', p.CurrentAbility), kv('Potential Ability', p.PotentialAbility),
      kv('Home Reputation', p.HomeReputation), kv('Current Reputation', p.CurrentReputation), kv('World Reputation', p.WorldReputation), kv('Value', money(st.Value)));
    const pct = (v) => scout.fixed2(v) + ' %';
    const scoutBox = el('div', { class: 'pBox' }, el('h4', { text: 'Scout Rating' }), kv('Goalkeeper', pct(p.GKScout)), kv('Defender', pct(p.DScout)),
      kv('Defensive Midfielder', pct(p.DMScout)), kv('Midfielder', pct(p.MScout)), kv('Attacking Midfielder', pct(p.AMScout)), kv('Wing', pct(p.WScout)), kv('Attacker', pct(p.AScout)));
    const lines = [];
    const k = st.Contract;
    lines.push(`Type: ${k ? cm.contractTypeToStr(k.ContractType) : ''}`);
    lines.push(`Wages: ${k ? money(k.Wage) + ' per week' : ''}`);
    if (k) {
      lines.push(`Started: ${cm.cmDateToString(k.DateStarted)}`);
      let prot;
      if (k.DateStarted.year < 2001 || (k.DateStarted.year === 2001 && k.DateStarted.day < 244)) prot = 'Yes';
      else {
        const yrs = cm.cmAge(k.DateStarted, st.DateOfBirth) >= 28 ? 2 : 3;
        prot = (k.DateStarted.year + yrs > gd.year || (k.DateStarted.year + yrs === gd.year && k.DateStarted.day > gd.day)) ? 'Yes' : `No (At least ${yrs} years since start of contract)`;
      }
      lines.push(`Protected: ${prot}`, `Expires: ${cm.cmDateToString(k.ContractExpires)}`);
      if (st.LoanContract) lines.push(`Loan Details: On loan from ${k.Club ? k.Club.ShortName : '?'} until ${cm.cmDateToString(st.LoanContract.ContractExpires)}`);
      lines.push(`Squad Status: ${cm.squadStatusToLongStr(k.SquadStatus)}`);
      const b = [];
      if (k.GoalBonus !== -1) b.push(`${money(k.GoalBonus)} Goal Bonus`);
      if (k.AssistBonus !== -1) b.push(`${money(k.AssistBonus)} Assist Bonus`);
      if (k.CleanSheetBonus !== -1) b.push(`${money(k.CleanSheetBonus)} Clean Sheet Bonus`);
      lines.push(`Bonuses: ${b.length ? b.join(', ') : 'None'}`);
    }
    const body = el('div', { style: 'width:760px' },
      el('div', { class: 'pHead', text: head + (st.ClubJob ? ` (${st.ClubJob.ShortName})` : '') }),
      el('div', { class: 'pBorn', text: born + '  ' + cm.fullPosition(p) }),
      el('div', { style: 'height:8px' }),
      el('div', { class: 'pGrid' }, grp('Technical', technical), grp('Mental', mental), el('div', {}, grp('Physical', physical))),
      el('div', { class: 'pBottom' }, el('div', { class: 'pBox' }, el('h4', { text: 'Contract' }), el('pre', { text: lines.join('\n') })),
        el('div', {}, ratings, el('div', { style: 'height:8px' }), scoutBox)));
    openDialog(`${nm}${st.ClubJob ? ' (' + st.ClubJob.Name + ')' : ''}`, body, [{ label: 'Close', def: true, value: 'ok' }]);
  }

  function showAbout() {
    openDialog('About CM Scout', el('div', { style: 'width:420px;line-height:1.55' },
      el('b', { text: 'CM Scout \u2014 Version 3.0' }), el('br'),
      'A modern scouting and save game tool for Championship Manager 01/02.', el('br'),
      '\u00a9 2026 Executor21', el('br'), el('br'),
      'Credits: Built upon and inspired by the original CM Scout 2.0 code by Michael Nygreen.'), [{ label: 'OK', def: true, value: 'ok' }]);
  }

  // ------------------------------------------------------------------ open / save
  async function openSave() {
    const r = await api.openSave(state.settings.gameDir);
    if (!r) return;
    if (r.error) { alertBox(`Could not read the file: ${r.error}`, 'error'); return; }
    state.settings = await api.setSettings({ gameDir: r.dir });
    await loadBytes(r.name, new Uint8Array(r.data.buffer || r.data, r.data.byteOffset || 0, r.data.byteLength));
  }

  async function loadBytes(name, bytes) {
    state.db = null; state.rows = []; setRows([]); updateMenuState();
    setStatus({ left: 'Clearing List', mid: '', right: '' });
    showGauge(true); setProgress(0);
    await tick();
    try {
      const db = await loadDatabase(bytes, { onStatus: (t) => setStatus({ left: t }), onProgress: setProgress });
      state.db = db;
      state.gameName = name.replace(/\.[^.]*$/, '');
      searchForm = null;
      showGauge(false);
      setStatus({ left: state.gameName, mid: '', right: cm.cmDateToString(db.gameDate) });
      updateMenuState();
    } catch (e) {
      console.error(e);
      showGauge(false);
      setStatus({ left: '', mid: '', right: '' });
      alertBox('An error occured while trying to open the file!\n' + e.message, 'error');
    }
  }

  async function saveList() {
    if (!state.rows.length) return;
    const file = await api.saveDialog({ dir: state.settings.saveDir });
    if (!file) return;
    const ext = (file.match(/\.[^.\\/]*$/) || [''])[0].toLowerCase();
    const dir = file.replace(/[\\/][^\\/]*$/, '');
    const gd = state.db.gameDate;
    const cols = state.cols.map((c) => ({ id: c.id, caption: C.defs[c.id][0] }));
    const get = (id, s) => C.getText(id, s, gd);
    let res;
    if (ext === '.pls') {
      res = await api.writeFile({ file, data: pls.writeList(state.rows, { interested: !!state.settings.interested, fixForCm0102: true }) });
    } else if (ext === '.csv') res = await api.writeFile({ file, data: writers.writeCsv(state.rows, cols, get), encoding: 'latin1' });
    else if (ext === '.txt') res = await api.writeFile({ file, data: writers.writeTxt(state.rows, cols, get), encoding: 'latin1' });
    else { alertBox('Unknown file type. Use .pls, .csv or .txt', 'warning'); return; }
    if (!res.ok) { alertBox('Could not write the file: ' + res.error, 'error'); return; }
    state.settings = await api.setSettings({ saveDir: dir });
  }

  // ------------------------------------------------------------------ boot
  window.__cmTest = { loadBytes, runPlayerSearch, showPlayerSearch, showPlayer, state, showPreferences };
  $('tbOpen').addEventListener('click', openSave);
  $('tbSave').addEventListener('click', saveList);
  $('tbPSearch').addEventListener('click', showPlayerSearch);
  $('tbTSearch').addEventListener('click', showTeamSearch);
  api.onMenu((a) => ({ open: openSave, save: saveList, preferences: showPreferences, playerSearch: showPlayerSearch, teamSearch: showTeamSearch, about: showAbout }[a] || (() => {}))());

  (async () => {
    state.settings = await api.getSettings();
    const loc = api.locale();
    try { scout.setDecimalSeparator(new Intl.NumberFormat(loc).format(1.5).charAt(1) || '.'); } catch (e) { /* keep */ }
    const valid = Array.isArray(state.settings.columns) && state.settings.columns.every((c) => C.defs[c.id]);
    state.cols = valid && state.settings.columns.length ? state.settings.columns : defaultColState();
    renderHeader(); renderRows(true); updateMenuState();
  })();
})();
