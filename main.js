/* «Словарь» — экран приложения. Грузится из sync.js после входа (EKM_CONFIG.main).
   Адреса: без решётки — поиск; #<лемма> — статья. Системное «назад» — из статьи к списку. */
(() => {
  const $ = id => document.getElementById(id);
  /* язык словаря (28.11.2026): EKM_CONFIG.slovarLang — 'el' («Словарь») или 'en' («Dictionary», tools/app.py slovar-site --lang en) */
  const LANG = window.EKM_CONFIG.slovarLang || 'el', SL = Slovar.yazyk(LANG);
  /* выбора голоса нет (как в Экмафиси, Ваше слово 28.11 и 12.12.2026): голос сервера, телефон — только если сервера нет */
  try { localStorage.removeItem('ekmafisi-golos'); } catch (e) {}
  $('app').classList.remove('hidden');
  /* #<лемма> — статья, #<лемма>/tab — её таблицы спряжения или склонения, #<лемма>/etym — её происхождение, #<лемма>/pis — «Как пишется», #<лемма>/skl — «Склонение» */
  const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); if (!h) return [null, null]; const m = h.match(/\/(tab|etym|hist|pis|skl)$/); return m ? [h.slice(0, -m[0].length), m[1]] : [h, null]; };
  const api = SL.mount($('slv'), {
    aside: $('setOpen'),
    dve: true,  /* от 1000 px — две панели: список слева, статья справа (27.11.2026) */
    onPick(l, m) { history.pushState({ d: ((history.state && history.state.d) || 0) + 1 }, '', '#' + encodeURIComponent(l) + (m ? '/' + m : '')); api.show(l, m); },
    onSpisok() { history.pushState({ d: ((history.state && history.state.d) || 0) + 1 }, '', location.pathname + location.search); },  /* печатают поверх статьи — список новым шагом */
    onBack() {
      if (history.state && history.state.d) history.back();
      else { history.replaceState(null, '', location.pathname + location.search); api.show(null); }  /* открыто ссылкой прямо на статью */
    }
  });
  addEventListener('popstate', () => api.show(...fromHash()));
  /* ⌘← / ⌘→ и ⌘[ / ⌘] на Маке, Alt+← / Alt+→ на Windows и Linux — назад и вперёд, как в Chrome и в Экмафиси (Ваше слово 12.12.2026):
     в установленном окне приложения ⌘← браузер сам не ведёт. В поле с текстом стрелки — курсору; открыто ссылкой прямо на статью — к списку */
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.shiftKey || e.ctrlKey || (MAC ? (!e.metaKey || e.altKey) : (!e.altKey || e.metaKey))) return;
    const arrow = e.key === 'ArrowLeft' || e.key === 'ArrowRight', dir = e.key === 'ArrowLeft' || e.code === 'BracketLeft' ? -1 : e.key === 'ArrowRight' || e.code === 'BracketRight' ? 1 : 0;
    if (!dir || (!MAC && !arrow)) return;
    const f = document.activeElement;
    if (arrow && f && (f.isContentEditable || (/^(INPUT|TEXTAREA)$/.test(f.tagName) && f.value))) return;
    e.preventDefault();
    if (dir > 0) history.forward();
    else if (history.state && history.state.d) history.back();
    else if (location.hash) { history.replaceState(null, '', location.pathname + location.search); api.show(null); }
  });
  api.show(...fromHash());
  /* поле поиска само фокус не берёт (27.11.2026): открытие и возврат в приложение — без клавиатуры; нажал на поле — она */

  /* настройки: почта (выход), тема (своя), скорость голоса и шрифт (общие с Экмафиси). Замер открытия — Slovar.zamer, в консоли */
  $('setOpen').onclick = () => { const on = $('settings').classList.toggle('hidden'); $('setOpen').setAttribute('aria-expanded', String(!on)); paint(); };
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  /* тема — один значок: светлая (солнце) или тёмная (луна), нажатие — другая. Без «как в системе» (Ваше слово 27.11.2026, как в Экмафиси
     с 26.11): не выбрана — пока как в системе, первое нажатие выбирает */
  const TNAME = { light: 'светлая', dark: 'тёмная' };
  const TICON = {
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    dark: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'
  };
  const tema = () => { const t = get('slovar-theme'); return TNAME[t] ? t : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; };
  const skor = () => { const v = +(get('slovar-skorost') || 0.9); return v >= 0.5 && v <= 1.5 ? v : 0.9; };  /* читает slovar.js при каждом нажатии 🔊 */
  function paint() {
    const t = tema(), up = +(get('ekmafisi-up') || 0), sk = skor();
    $('setTheme').innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TICON[t]}</svg>`;
    $('setTheme').setAttribute('aria-label', 'Тема: ' + TNAME[t] + '. Сменить');
    $('setSkor').value = sk; $('skorV').textContent = 'Скорость голоса: ' + sk.toLocaleString('ru-RU', { minimumFractionDigits: 1 });
    $('setBig').value = up; $('bigV').textContent = 'Шрифт: ' + (up ? '+' + up : 'обычный');
    $('slvN').textContent = SL.opisanie(); $('slvN').classList.toggle('hidden', !$('slvN').textContent);
    $('who').textContent = EK.email || 'Войти с Google'; $('who').classList.toggle('vhod', !EK.email);
  }
  $('akk').onclick = () => { const on = $('akkBox').classList.toggle('hidden'); $('akk').setAttribute('aria-expanded', String(!on)); };
  /* «Обновить» — проверить новую оболочку и перезапустить страницу */
  $('obnov').onclick = async () => {
    $('obnov').disabled = true;
    try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r) await r.update(); } catch (e) {}
    location.reload();
  };
  $('setTheme').onclick = () => {
    const t = tema() === 'dark' ? 'light' : 'dark';
    set('slovar-theme', t); document.documentElement.dataset.theme = t;
    paint();
  };
  $('setBig').oninput = e => { set('ekmafisi-up', e.target.value); document.documentElement.style.setProperty('--up', e.target.value + 'px'); paint(); };
  $('setSkor').oninput = e => { set('slovar-skorost', e.target.value); paint(); };
  /* почта — нажатие: выход после одного вопроса; не вошёл — на её месте «Войти с Google» */
  $('who').onclick = () => {
    if (!EK.email) {
      const google = () => { const b = $('loginBtn'); if (b) b.click(); };
      if (!EK.vhodIos) return google();
      /* значок на айфоне: в буфере вход, скопированный в Экмафиси, — войти им, иначе через Google */
      navigator.clipboard.readText().then(t => EK.vhodKlyuch(t)).catch(google);
      return;
    }
    if (confirm(`Выйти из аккаунта ${EK.email}?`)) EK.signOut();
  };
})();
