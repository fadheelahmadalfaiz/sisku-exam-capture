// ==UserScript==
// @name         SISKU Exam Capture (unduh soal ujian)
// @namespace    sisku.exam.capture
// @version      1.4
// @description  Mengunduh naskah soal (JSON + HTML) otomatis saat ujian dibuka. Unduh ulang via Ctrl+Shift+D.
// @match        https://sisku.up.railway.app/*
// @updateURL    https://github.com/fadheelahmadalfaiz/sisku-exam-capture/releases/latest/download/sisku-exam-capture.user.js
// @downloadURL  https://github.com/fadheelahmadalfaiz/sisku-exam-capture/releases/latest/download/sisku-exam-capture.user.js
// @supportURL   https://github.com/fadheelahmadalfaiz/sisku-exam-capture/issues
// @run-at       document-start
// @grant        none
// ==/UserScript==

/*  Pakai
    1. Violentmonkey/Tampermonkey → New script → tempel file ini → simpan.
    2. Mulai ujian seperti biasa. Unduhan berjalan sendiri sekali per sesi
       (JSON + HTML berpasangan) tepat setelah soal pertama tampil.
    3. Tidak ada tombol di layar. Naskah tetap tersimpan di perangkat (5 sesi terakhir);
       unduh ulang kapan saja dengan Ctrl+Shift+D.
    Catatan: kunci jawaban tidak ikut, karena respons siswa tidak memuatnya.
*/

(function () {
  'use strict';
  if (window.__siskuCapture) return;

  const AUTO_DOWNLOAD = true;
  const STORE_PREFIX = 'sisku-captured-';
  const MAX_KEEP = 5;
  const state = { autoDone: new Set() };
  window.__siskuCapture = state;

  const safeName = (value) => String(value || 'soal').replace(/[^\w.\-]+/g, '_').slice(0, 60);
  const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');

  function save(sessionId, payload) {
    try {
      localStorage.setItem(STORE_PREFIX + sessionId, JSON.stringify(payload));
      const index = JSON.parse(localStorage.getItem(STORE_PREFIX + 'index') || '[]')
        .filter((id) => id !== sessionId);
      localStorage.setItem(STORE_PREFIX + 'index', JSON.stringify([sessionId, ...index].slice(0, MAX_KEEP)));
    } catch (_) {}
  }

  function load(sessionId) {
    try { return JSON.parse(localStorage.getItem(STORE_PREFIX + sessionId) || 'null'); } catch (_) { return null; }
  }

  function latest() {
    try {
      const index = JSON.parse(localStorage.getItem(STORE_PREFIX + 'index') || '[]');
      for (const id of index) { const data = load(id); if (data) return data; }
    } catch (_) {}
    return null;
  }

  // ---------- unduh otomatis ----------
  // Tidak ada tombol. Unduhan berjalan sekali per sesi, tepat setelah soal pertama
  // benar-benar tampil di layar, jadi pengawas bisa melihat prosesnya terjadi.
  function autoDump(sessionId) {
    if (!AUTO_DOWNLOAD || !sessionId || state.autoDone.has(sessionId)) return;
    if (!document.querySelector('#exam-question-list .exam-question')) return;
    state.autoDone.add(sessionId);
    setTimeout(() => dump(), 600);
  }

  function download(name, mime, text) {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = name;
    document.body.append(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 20_000);
  }

  function toHtml(payload) {
    const esc = (value) => String(value == null ? '' : value)
      .replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]));
    const rows = payload.questions.map((question, index) => {
      const options = Object.entries(question.options || {})
        .map(([key, option]) => `<li><b>${esc(key)}.</b> ${esc(option)}</li>`).join('');
      const image = question.imageUrl
        ? `<div><img src="${esc(question.imageUrl)}" style="max-width:100%"></div>` : '';
      const plain = ['ISIAN', 'ESAI'].includes(String(question.type).toUpperCase())
        ? `<p><i>jawaban: ${'_'.repeat(60)}</i></p>` : '';
      return `<section style="page-break-inside:avoid;margin:0 0 18px">` +
        `<p><b>${index + 1}. ${esc(question.question)}</b> <small>(${esc(question.type)})</small></p>` +
        `${image}<ol type="A">${options}</ol>${plain}</section>`;
    }).join('');
    return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${esc(payload.title)}</title>
<style>body{font:14px/1.6 system-ui,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;color:#0f172a}
h1{font-size:18px}small{color:#64748b}ol{padding-left:22px}</style></head><body>
<h1>${esc(payload.title)}</h1><p><small>Diambil ${esc(payload.capturedAt)} · ${payload.questions.length} soal</small></p>${rows}</body></html>`;
  }

  // ---------- capture dari respons /start ----------
  const origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const method = ((init && init.method) || 'GET').toUpperCase();
    const match = url.match(/\/api\/v1\/exams\/([^/]+)\/start/);
    if (!match || method !== 'POST') return origFetch(input, init);

    return origFetch(input, init).then(async (response) => {
      if (!response.ok) return response;
      const copy = response.clone();
      try {
        const data = await copy.json();
        if (!Array.isArray(data.questions) || !data.questions.length) return response;
        const sessionId = data.session?.id || decodeURIComponent(match[1]);
        save(sessionId, {
          sessionId,
          title: `${data.session?.examType || 'UJIAN'} ${data.session?.subject || ''} · Kelas ${data.session?.classCode || '-'}`.trim(),
          capturedAt: new Date().toLocaleString('id-ID'),
          source: 'response',
          questions: data.questions.map((question, index) => ({
            number: question.number ?? index + 1,
            id: question.id,
            type: question.type,
            level: question.level,
            question: question.question,
            imageUrl: question.imageUrl || '',
            options: question.options || {}
          }))
        });
        if (AUTO_DOWNLOAD) autoDump(sessionId);
      } catch (_) {}
      return response;
    });
  };

  // ---------- cadangan: baca dari DOM (attempt lanjutan) ----------
  function harvestDom() {
    const cards = Array.from(document.querySelectorAll('#exam-question-list .exam-question'));
    if (!cards.length) return;
    const existing = latest();
    if (existing && existing.source === 'response' && existing.questions.length === cards.length) return;
    const sessionId = 'dom-' + stamp();
    save(sessionId, {
      sessionId,
      title: (document.querySelector('#exam-runner-title')?.textContent || 'Naskah soal').trim(),
      capturedAt: new Date().toLocaleString('id-ID'),
      source: 'dom',
      questions: cards.map((card, index) => {
        const legend = card.querySelector('legend')?.textContent || '';
        const type = card.querySelector('input[type=checkbox]') ? 'PGK'
          : card.querySelector('textarea') ? 'ESAI'
            : card.querySelector('input[type=radio]') ? 'PG' : 'ISIAN';
        return {
          number: card.dataset.number || index + 1,
          id: card.dataset.questionId || '',
          type,
          question: legend.replace(/^\d+\.\s*/, ''),
          imageUrl: card.querySelector('img')?.src || '',
          options: Object.fromEntries(Array.from(card.querySelectorAll('.answer-option'))
            .map((label) => [label.dataset.option, label.querySelector('span')?.textContent.replace(/^[A-E]\.\s*/, '') || '']))
        };
      })
    });
  }

  // Unduhan selalu berpasangan: JSON (data mentah) dan HTML (siap cetak),
  // nama sama, hanya beda ekstensi, dengan jeda kecil agar browser tidak menolak unduhan ganda.
  function dump() {
    const payload = latest();
    if (!payload) return;
    const base = safeName(payload.title) + '_' + stamp();
    download(base + '.json', 'application/json', JSON.stringify(payload, null, 2));
    setTimeout(() => download(base + '.html', 'text/html', toHtml(payload)), 350);
  }

  // Unduhan manual lewat pintasan, tanpa tombol di layar.
  const flash = (message) => {
    if (!document.body) return;
    const element = document.createElement('div');
    element.textContent = message;
    element.style.cssText = 'position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));' +
      'transform:translateX(-50%);z-index:2147483647;padding:7px 12px;border-radius:999px;' +
      'background:rgba(15,23,42,.9);color:#f8fafc;font:600 11px/1.3 system-ui,sans-serif;pointer-events:none';
    document.body.append(element);
    setTimeout(() => element.remove(), 1800);
  };

  function manualDump() {
    // runner terbuka tapi data belum tersimpan (mis. attempt dilanjutkan) -> kumpulkan dulu
    if (!latest() && document.querySelector('#exam-question-list .exam-question')) harvestDom();
    if (!latest()) { flash('Belum ada naskah untuk diunduh'); return; }
    dump();
    flash('Naskah diunduh');
  }

  function bindShortcuts() {
    document.addEventListener('keydown', (event) => {
      if (!event.ctrlKey || !event.shiftKey || event.altKey) return;
      if (String(event.key || '').toLowerCase() !== 'd') return;
      event.preventDefault();
      manualDump();
    }, true);
  }

  // Cadangan: soal bisa muncul lewat DOM (attempt dilanjutkan tanpa respons /start).
  // Saat itu data belum ada di penyimpanan, jadi kumpulkan dulu baru unduh.
  function observeList() {
    const attach = (target) => {
      new MutationObserver(() => {
        if (!target.querySelector('.exam-question')) return;
        harvestDom();
        autoDump('dom-' + target.querySelectorAll('.exam-question').length);
      }).observe(target, { childList: true, subtree: false });
    };
    const list = document.querySelector('#exam-question-list');
    if (list) { attach(list); return; }
    const watcher = new MutationObserver(() => {
      const target = document.querySelector('#exam-question-list');
      if (!target) return;
      watcher.disconnect();
      attach(target);
    });
    watcher.observe(document.body, { childList: true, subtree: true });
  }

  const boot = () => {
    if (!document.body) return setTimeout(boot, 60);
    observeList();
    bindShortcuts();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
