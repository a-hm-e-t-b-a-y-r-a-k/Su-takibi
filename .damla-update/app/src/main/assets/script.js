const $ = selector => document.querySelector(selector);
const todayKey = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const dayOffset = (key, amount) => { const d = new Date(`${key}T12:00:00`); d.setDate(d.getDate() + amount); return todayKeyFromDate(d); };
const todayKeyFromDate = d => { const copy = new Date(d); copy.setMinutes(copy.getMinutes() - copy.getTimezoneOffset()); return copy.toISOString().slice(0, 10); };
const freshState = () => ({ date: todayKey(), total: 0, target: 2000, entries: [], history: [], customAmount: 350, reminderHours: 0, darkTheme: false });
let state;
try {
  const saved = JSON.parse(localStorage.getItem('damla-state') || 'null');
  state = { ...freshState(), ...(saved || {}) };
  state.history = Array.isArray(state.history) ? state.history : [];
  state.entries = Array.isArray(state.entries) ? state.entries.map(item => typeof item === 'number' ? item : Number(item.amount) || 0) : [];
  if (!saved || !saved.date) state.date = todayKey();
  if (state.date < todayKey()) {
    const records = new Map(state.history.map(item => [item.date, item]));
    records.set(state.date, { date: state.date, total: Number(state.total) || 0, target: Number(state.target) || 2000, entries: state.entries.length });
    for (let ago = 1; ago < 30; ago++) {
      const key = dayOffset(todayKey(), -ago);
      if (key <= state.date) break;
      if (!records.has(key)) records.set(key, { date: key, total: 0, target: Number(state.target) || 2000, entries: 0 });
    }
    state.history = [...records.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-30);
    state.date = todayKey(); state.total = 0; state.entries = [];
  } else if (state.date > todayKey()) { state.date = todayKey(); state.total = 0; state.entries = []; }
} catch { state = freshState(); }

const totalEl = $('#total'), targetLabel = $('#target-label'), percentEl = $('#percent'), fill = $('#fill'), track = $('.track'), glasses = $('#glasses'), undoButton = $('#undo');
$('#date-label').textContent = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).toLocaleUpperCase('tr-TR');
function persist() { try { localStorage.setItem('damla-state', JSON.stringify(state)); } catch {} }
function dayMap() { return new Map([...state.history, { date: todayKey(), total: state.total, target: state.target, entries: state.entries.length }].map(item => [item.date, item])); }
function goalDays() { return [...dayMap().values()].filter(day => day.target > 0 && day.total >= day.target).length; }
function streak() {
  const records = dayMap(); let cursor = todayKey(); let count = 0;
  while (true) { const day = records.get(cursor); if (!day || day.total < day.target) break; count++; cursor = dayOffset(cursor, -1); }
  return count;
}
function renderInsights() {
  const records = dayMap(), days = Array.from({ length: 7 }, (_, i) => dayOffset(todayKey(), i - 6)).map(key => records.get(key) || { date: key, total: 0, target: state.target });
  const max = Math.max(state.target, ...days.map(day => day.total), 1);
  const chart = $('#history-chart'); chart.replaceChildren(...days.map(day => {
    const col = document.createElement('div'); col.className = 'chart-day';
    const bar = document.createElement('div'); bar.className = `chart-bar${day.total >= day.target && day.target ? ' met' : ''}`; bar.style.height = `${Math.max(4, Math.round(day.total / max * 88))}px`; bar.title = `${day.total.toLocaleString('tr-TR')} / ${day.target.toLocaleString('tr-TR')} ml`;
    const value = document.createElement('small'); value.textContent = day.total ? `${Math.round(day.total / 100) / 10}L` : '—';
    const label = document.createElement('span'); label.textContent = new Intl.DateTimeFormat('tr-TR', { weekday: 'short' }).format(new Date(`${day.date}T12:00:00`)).replace('.', '');
    col.append(value, bar, label); return col;
  }));
  const streakCount = streak(), daysMet = goalDays();
  $('#streak-count').textContent = `${streakCount} ${streakCount === 1 ? 'gün' : 'gün'}`;
  $('#goal-days').textContent = `${daysMet} hedef günü`;
  $('#streak-summary').textContent = streakCount ? `🔥 ${streakCount} günlük seri · ${daysMet} hedef günü` : `${daysMet} hedef günü tamamlandı`;
  const totalEntries = state.history.reduce((sum, day) => sum + (Number(day.entries) || 0), 0) + state.entries.length;
  const badges = [
    { icon: '💧', name: 'İlk hedef', detail: 'İlk günlük hedefini tamamla', earned: daysMet >= 1 },
    { icon: '🔥', name: '3 günlük seri', detail: 'Üç gün üst üste hedefini tamamla', earned: streakCount >= 3 },
    { icon: '🏅', name: '7 günlük seri', detail: 'Yedi gün üst üste hedefini tamamla', earned: streakCount >= 7 },
    { icon: '🌟', name: 'İstikrarlı', detail: 'Toplam 7 hedef günü tamamla', earned: daysMet >= 7 },
    { icon: '🥤', name: 'Yudum ustası', detail: 'Toplam 25 su kaydı ekle', earned: totalEntries >= 25 }
  ];
  $('#badge-count').textContent = `${badges.filter(b => b.earned).length} / ${badges.length}`;
  $('#badge-list').replaceChildren(...badges.map(badge => { const item = document.createElement('div'); item.className = `badge${badge.earned ? ' earned' : ''}`; item.innerHTML = `<span>${badge.icon}</span><div><b>${badge.name}</b><small>${badge.detail}</small></div><strong>${badge.earned ? '✓' : '·'}</strong>`; return item; }));
}
function render() {
  const percentage = Math.min(100, Math.round(state.total / state.target * 100));
  totalEl.textContent = state.total.toLocaleString('tr-TR'); targetLabel.textContent = `${state.target.toLocaleString('tr-TR')} ml`; $('#end-label').textContent = targetLabel.textContent;
  percentEl.textContent = `${percentage}%`; fill.style.width = `${percentage}%`; track.setAttribute('aria-valuenow', percentage);
  const count = Math.min(12, Math.max(1, Math.ceil(state.target / 250)));
  glasses.replaceChildren(...Array.from({ length: count }, (_, i) => { const glass = document.createElement('span'); glass.className = `glass${state.total >= (i + 1) * (state.target / count) ? ' filled' : ''}`; return glass; }));
  undoButton.disabled = !state.entries.length; document.body.classList.toggle('dark-theme', !!state.darkTheme);
  document.querySelector('meta[name="theme-color"]').content = state.darkTheme ? '#101b1a' : '#f4fbf8';
  if (window.DamlaAndroid) window.DamlaAndroid.setDarkTheme(!!state.darkTheme);
  renderInsights();
}
function addWater(amount) { amount = Math.round(Number(amount) / 25) * 25; if (!Number.isFinite(amount) || amount < 25 || amount > 2000) return; state.entries.push(amount); state.total += amount; persist(); render(); if (navigator.vibrate) navigator.vibrate(18); }
document.querySelectorAll('.quick-button').forEach(button => button.addEventListener('click', () => addWater(Number(button.dataset.amount))));
undoButton.addEventListener('click', () => { const last = state.entries.pop(); if (!last) return; state.total = Math.max(0, state.total - last); persist(); render(); });
$('#settings-button').addEventListener('click', () => { $('#target-input').value = state.target; $('#custom-input').value = state.customAmount; $('#reminder-input').value = String(state.reminderHours); $('#theme-input').checked = !!state.darkTheme; $('#settings-dialog').showModal(); });
$('#settings-form').addEventListener('submit', event => {
  event.preventDefault();
  const target = Math.round(Number($('#target-input').value) / 250) * 250, custom = Math.round(Number($('#custom-input').value) / 25) * 25;
  if (target < 250 || target > 10000 || custom < 25 || custom > 2000) { $('#target-input').reportValidity(); return; }
  state.target = target; state.customAmount = custom; state.reminderHours = Number($('#reminder-input').value); state.darkTheme = $('#theme-input').checked;
  persist(); render();
  if (window.DamlaAndroid) window.DamlaAndroid.setReminders(state.reminderHours);
  $('#reminder-note').textContent = state.reminderHours ? 'Hatırlatma ayarı kaydedildi. Android bildirim izni gerekir.' : 'Hatırlatmalar kapalı.';
  $('#settings-dialog').close();
});
$('#custom-add').addEventListener('click', () => { $('#custom-amount').value = state.customAmount; $('#custom-dialog').showModal(); });
$('#custom-form').addEventListener('submit', event => { event.preventDefault(); const amount = Math.round(Number($('#custom-amount').value) / 25) * 25; if (amount < 25 || amount > 2000) { $('#custom-amount').reportValidity(); return; } state.customAmount = amount; persist(); addWater(amount); $('#custom-dialog').close(); });
$('#insights-button').addEventListener('click', () => { renderInsights(); $('#insights-dialog').showModal(); });
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.close).close()));
render();
