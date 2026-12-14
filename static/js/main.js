/* ===== مِداد — سكربتات عامة ===== */
(function () {
  const $ = (s, r = document) => r.querySelector(s);

  // الوضع الليلي
  const root = document.documentElement, tbtn = $('#themeToggle');
  const SUN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M4.3 4.3l1.7 1.7M18 18l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.3 19.7L6 18M18 6l1.7-1.7"/></svg>';
  const MOON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/></svg>';
  const paint = () => { if (tbtn) tbtn.innerHTML = root.dataset.theme === 'dark' ? SUN : MOON; };
  paint();
  tbtn && tbtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    paint();
  });

  // إشعارات Toast
  window.toast = function (msg, type = 'info', ms = 4500) {
    const box = $('#toasts'); if (!box) return;
    const t = document.createElement('div');
    t.className = 'toast ' + (type === 'message' ? 'info' : type);
    t.setAttribute('role', 'status');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, ms);
  };
  try {
    JSON.parse($('#flash-data').dataset.messages || '[]').forEach(([cat, msg]) => toast(msg, cat));
  } catch (e) {}

  // نسخ إلى الحافظة مع تأكيد بصري
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta);
      ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
    }
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (b) {
      const old = b.textContent;
      if (await copyText(b.dataset.copy)) { b.textContent = 'تم النسخ ✓'; toast('تم النسخ', 'success', 1800); }
      else toast('تعذّر النسخ، انسخ يدوياً.', 'error');
      setTimeout(() => (b.textContent = old), 1800);
    }
    if (e.target.closest('[data-print]')) window.print();
    const tg = e.target.closest('[data-toggle]');
    if (tg) {
      const el = $(tg.dataset.toggle); el.hidden = !el.hidden;
      tg.textContent = el.hidden ? 'عرض النص الكامل' : 'إخفاء النص الكامل';
      if (!el.hidden) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  // مؤشر قوة كلمة المرور
  const meter = $('#strength');
  if (meter) {
    const input = document.getElementById(meter.dataset.for), bar = $('i', meter), label = $('small', meter);
    input.addEventListener('input', () => {
      const v = input.value;
      let s = 0;
      if (v.length >= 8) s++;
      if (v.length >= 12) s++;
      if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
      if (/\d/.test(v)) s++;
      if (/[^A-Za-z0-9]/.test(v)) s++;
      if (!v) s = 0;
      const lv = s <= 2 ? 0 : s === 3 ? 1 : 2;
      bar.style.width = (v ? Math.max(12, s * 20) : 0) + '%';
      bar.style.background = ['#c2333b', '#b45309', '#15803d'][lv];
      label.textContent = !v ? '8 أحرف على الأقل' : ['ضعيفة', 'متوسطة', 'قوية'][lv];
    });
  }
})();
