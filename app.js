const state = {
  balance: 1250,
  lastWin: 0,
  lastMultiplier: 0,
  spins: 0,
  bet: 10,
  quick: false,
};

const symbols = [
  { icon: '🍬', weight: 22, type: 'base' },
  { icon: '🍭', weight: 20, type: 'base' },
  { icon: '🍇', weight: 18, type: 'base' },
  { icon: '🍋', weight: 16, type: 'base' },
  { icon: '💎', weight: 10, type: 'premium' },
  { icon: '💣', weight: 9, type: 'bomb' },
  { icon: '⭐', weight: 5, type: 'bonus' },
];

const payouts = {
  '🍬': 1.2,
  '🍭': 1.4,
  '🍇': 1.7,
  '🍋': 2.1,
  '💎': 4.5,
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const reels = $('#reels');
const toast = $('#toast');

function weightedRandom() {
  const total = symbols.reduce((sum, s) => sum + s.weight, 0);
  let roll = Math.random() * total;
  for (const s of symbols) {
    roll -= s.weight;
    if (roll <= 0) return s;
  }
  return symbols[0];
}

function formatMoney(value) {
  return `${value.toFixed(2)} USDT`;
}

function renderReels(result = []) {
  if (!result.length) {
    result = Array.from({ length: 18 }, () => ({ icon: '💎', win: false, bonus: false }));
  }
  reels.innerHTML = result.map(item => `
    <div class="symbol ${item.win ? 'win' : ''} ${item.bonus ? 'bonus' : ''}">${item.icon}</div>
  `).join('');
}

function updateUI() {
  $('#balanceValue').textContent = formatMoney(state.balance);
  $('#walletBalance').textContent = formatMoney(state.balance);
  $('#heroBalance').textContent = formatMoney(state.balance);
  $('#lastWin').textContent = formatMoney(state.lastWin);
  $('#lastMultiplier').textContent = `${state.lastMultiplier.toFixed(2)}x`;
  $('#spinCount').textContent = String(state.spins);
  $('#betInput').value = state.bet;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function getBonusMultiplier() {
  const table = [4, 6, 8, 10, 12, 15, 18, 20, 25, 35, 50, 100];
  return table[Math.floor(Math.random() * table.length)];
}

function spin() {
  if (state.balance < state.bet) {
    showToast('Недостаточно баланса для спина');
    return;
  }

  state.balance -= state.bet;
  state.spins += 1;

  const result = Array.from({ length: 18 }, () => {
    const s = weightedRandom();
    return { icon: s.icon, type: s.type, win: false, bonus: s.type === 'bonus' };
  });

  const counts = {};
  for (const item of result) {
    counts[item.icon] = (counts[item.icon] || 0) + 1;
  }

  let totalMultiplier = 0;
  let bombMultiplier = 0;
  let bonusMultiplier = 0;
  const winIcons = new Set();

  Object.entries(payouts).forEach(([icon, base]) => {
    if ((counts[icon] || 0) >= 3) {
      const extra = Math.max(0, counts[icon] - 3) * 0.35;
      totalMultiplier += base + extra;
      winIcons.add(icon);
    }
  });

  const bombCount = counts['💣'] || 0;
  for (let i = 0; i < bombCount; i++) {
    bombMultiplier += [2, 3, 5, 8, 10][Math.floor(Math.random() * 5)];
  }

  const bonusCount = counts['⭐'] || 0;
  if (bonusCount >= 3) {
    bonusMultiplier = getBonusMultiplier();
    showToast(`Bonus round: +${bonusMultiplier}x к ставке`);
  }

  result.forEach(item => {
    if (winIcons.has(item.icon)) item.win = true;
    if (item.icon === '💣' && bombCount > 0) item.win = true;
    if (item.icon === '⭐' && bonusCount >= 3) item.win = true;
  });

  totalMultiplier += bombMultiplier + bonusMultiplier;
  totalMultiplier = Math.min(totalMultiplier, 3000);

  const win = state.bet * totalMultiplier;
  state.lastWin = win;
  state.lastMultiplier = totalMultiplier;
  state.balance += win;

  renderReels(result);
  updateUI();

  if (win > 0) {
    showToast(`Выигрыш ${formatMoney(win)} • ${totalMultiplier.toFixed(2)}x`);
  } else {
    showToast('Мимо. Пробуй ещё');
  }
}

function bindNav() {
  $$('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.nav;
      $$('.screen').forEach(s => s.classList.remove('active'));
      $(`#screen-${target}`).classList.add('active');
      $$('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.nav === target));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

$('#betDown').addEventListener('click', () => {
  state.bet = Math.max(1, state.bet - 1);
  updateUI();
});

$('#betUp').addEventListener('click', () => {
  state.bet = Math.min(1000, state.bet + 1);
  updateUI();
});

$('#betInput').addEventListener('change', (e) => {
  const value = Number(e.target.value);
  state.bet = Number.isFinite(value) ? Math.min(1000, Math.max(1, value)) : 10;
  updateUI();
});

$('#spinButton').addEventListener('click', spin);
$('#quickSpin').addEventListener('click', () => {
  state.quick = !state.quick;
  $('#quickSpin').textContent = state.quick ? 'Quick Spin: On' : 'Quick Spin';
  showToast(state.quick ? 'Quick Spin включён' : 'Quick Spin выключен');
});

bindNav();
renderReels();
updateUI();
