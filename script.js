(() => {
  'use strict';

  /* ===== Grade scale (Thai university style) ===== */
  const GRADE_SCALE = [
    { min: 80, letter: 'A',  gpa: 4.0, tier: 'great', emoji: '⭐', text: 'เก่งมาก!' },
    { min: 75, letter: 'B+', gpa: 3.5, tier: 'good',  emoji: '👍', text: 'ทำได้ดี!' },
    { min: 70, letter: 'B',  gpa: 3.0, tier: 'good',  emoji: '👍', text: 'ทำได้ดี!' },
    { min: 65, letter: 'C+', gpa: 2.5, tier: 'mid',   emoji: '🙂', text: 'พอใช้ได้' },
    { min: 60, letter: 'C',  gpa: 2.0, tier: 'mid',   emoji: '🙂', text: 'พอใช้ได้' },
    { min: 55, letter: 'D+', gpa: 1.5, tier: 'low',   emoji: '✏️', text: 'ลองใหม่นะ' },
    { min: 50, letter: 'D',  gpa: 1.0, tier: 'low',   emoji: '✏️', text: 'ลองใหม่นะ' },
    { min: -Infinity, letter: 'F', gpa: 0.0, tier: 'low', emoji: '✏️', text: 'สู้ต่อไปนะ' }
  ];

  function gradeFor(percent) {
    return GRADE_SCALE.find(g => percent >= g.min);
  }

  const BAR_COLOR = {
    great: '#F5B942',
    good:  '#9FE8C4',
    mid:   '#AED8FF',
    low:   '#FFAEC5'
  };

  /* ===== DOM refs ===== */
  const rowsEl       = document.getElementById('rows');
  const rowTemplate   = document.getElementById('rowTemplate');
  const addRowBtn     = document.getElementById('addRow');
  const calcBtn       = document.getElementById('calcBtn');

  const reportItemsEl = document.getElementById('reportItems');
  const totalPercentEl = document.getElementById('totalPercent');
  const totalGpaEl    = document.getElementById('totalGpa');
  const percentMarkEl = document.getElementById('percentMark');
  const barFillEl      = document.getElementById('barFill');

  const badgeEl        = document.getElementById('badge');
  const badgeEmojiEl   = document.getElementById('badgeEmoji');
  const badgeLetterEl  = document.getElementById('badgeLetter');
  const badgeTextEl    = document.getElementById('badgeText');

  const confettiLayer  = document.getElementById('confettiLayer');

  /* ===== Row management ===== */
  function addRow(prefill) {
    const frag = rowTemplate.content.cloneNode(true);
    const row = frag.querySelector('[data-row]');

    if (prefill) {
      row.querySelector('.row__name').value   = prefill.name   ?? '';
      row.querySelector('.row__score').value  = prefill.score  ?? '';
      row.querySelector('.row__full').value   = prefill.full   ?? '';
      row.querySelector('.row__weight').value = prefill.weight ?? '';
    }

    row.querySelectorAll('input').forEach(input => {
      input.addEventListener('input', recalc);
    });

    row.querySelector('.row__del').addEventListener('click', () => {
      row.style.transition = 'opacity .18s ease, transform .18s ease';
      row.style.opacity = '0';
      row.style.transform = 'translateX(-6px)';
      setTimeout(() => { if (row.isConnected) { row.remove(); recalc(); } }, 190);
    });

    rowsEl.appendChild(row);
  }

  addRowBtn.addEventListener('click', () => addRow());

  /* seed with two example rows */
  addRow({ name: 'คณิตศาสตร์', full: 100, weight: 3 });
  addRow({ name: 'ภาษาอังกฤษ', full: 100, weight: 3 });

  /* ===== Calculation ===== */
  function recalc() {
    const rows = Array.from(rowsEl.querySelectorAll('[data-row]'));
    let weightedSum = 0;
    let weightTotal = 0;
    const items = [];

    rows.forEach(row => {
      const name   = row.querySelector('.row__name').value.trim();
      const score  = parseFloat(row.querySelector('.row__score').value);
      const full   = parseFloat(row.querySelector('.row__full').value);
      const weight = parseFloat(row.querySelector('.row__weight').value);

      if (!isFinite(score) || !isFinite(full) || full <= 0) return;
      const w = isFinite(weight) && weight > 0 ? weight : 1;
      const percent = Math.max(0, Math.min(100, (score / full) * 100));

      weightedSum += percent * w;
      weightTotal += w;

      items.push({ name: name || 'วิชาไม่มีชื่อ', percent });
    });

    /* --- item list --- */
    reportItemsEl.innerHTML = '';
    if (items.length === 0) {
      const li = document.createElement('li');
      li.className = 'report__empty';
      li.textContent = 'ยังไม่มีวิชาเลย ลองเพิ่มดูสิ ✎';
      reportItemsEl.appendChild(li);
    } else {
      items.forEach(it => {
        const li = document.createElement('li');
        const nameSpan = document.createElement('span');
        nameSpan.textContent = it.name;
        const valSpan = document.createElement('span');
        valSpan.textContent = `${it.percent.toFixed(1)}%`;
        li.append(nameSpan, valSpan);
        reportItemsEl.appendChild(li);
      });
    }

    /* --- totals --- */
    if (weightTotal > 0) {
      const percent = weightedSum / weightTotal;
      const grade = gradeFor(percent);

      totalPercentEl.textContent = `${percent.toFixed(2)}%`;
      totalGpaEl.textContent = `${grade.gpa.toFixed(2)} (${grade.letter})`;

      barFillEl.style.width = `${Math.max(0, Math.min(100, percent))}%`;
      barFillEl.style.background = BAR_COLOR[grade.tier];

      return { percent, grade };
    } else {
      totalPercentEl.textContent = '–';
      totalGpaEl.textContent = '–';
      barFillEl.style.width = '0%';
      return null;
    }
  }

  /* ===== Confetti ===== */
  function spawnConfetti(count, symbols) {
    const w = window.innerWidth;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      const left = Math.random() * w;
      const duration = 1.5 + Math.random() * 1.3;
      const delay = Math.random() * 0.3;
      const size = 0.8 + Math.random() * 0.8;
      piece.style.left = `${left}px`;
      piece.style.fontSize = `${size}rem`;
      piece.style.animationDuration = `${duration}s`;
      piece.style.animationDelay = `${delay}s`;
      confettiLayer.appendChild(piece);
      setTimeout(() => piece.remove(), (duration + delay) * 1000 + 100);
    }
  }

  /* ===== Brew / check button ===== */
  calcBtn.addEventListener('click', () => {
    const result = recalc();

    percentMarkEl.classList.remove('is-active');
    badgeEl.classList.remove('pop', 'tier-great', 'tier-good', 'tier-mid', 'tier-low');

    if (!result) {
      badgeEmojiEl.textContent = '✎';
      badgeLetterEl.textContent = '?';
      badgeTextEl.textContent = 'ใส่คะแนนก่อนนะ';
      return;
    }

    // trigger highlighter swipe
    requestAnimationFrame(() => percentMarkEl.classList.add('is-active'));

    // update + pop badge
    badgeEmojiEl.textContent = result.grade.emoji;
    badgeLetterEl.textContent = result.grade.letter;
    badgeTextEl.textContent = result.grade.text;

    void badgeEl.offsetWidth; // restart animation
    badgeEl.classList.add('pop', `tier-${result.grade.tier}`);

    if (result.grade.tier === 'great' || result.grade.tier === 'good') {
      spawnConfetti(16, ['⭐', '🎉', '✎', '✨']);
    } else {
      spawnConfetti(6, ['✎', '💧']);
    }
  });

  /* initial calc on load */
  recalc();
})();