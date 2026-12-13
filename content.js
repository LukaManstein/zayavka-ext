// Автоматически копирует заявку в буфер, как только она открылась на странице.
(function () {
  var LABELS = ['Выберите ваше местоположение', 'Укажите ваш контактный номер', 'Дополнительный контакт',
    'Что случилось', 'Работа остановлена', 'Ваше устройство', 'Описание запроса', 'Прикрепить файлы'];
  var lastCopied = '';
  // после обновления расширения в открытой вкладке остаётся старая копия скрипта:
  // новая копия ставит свой номер, старая это видит и выключается
  var GEN = String(Date.now()) + Math.random();
  document.documentElement.dataset.ztGen = GEN;
  function alive() {
    try { if (chrome.runtime && chrome.runtime.id && document.documentElement.dataset.ztGen === GEN) return true; } catch (e) {}
    clearInterval(timer);
    return false;
  }
  var timer;

  function parse(pageText) {
    var lines = pageText.split(/\r?\n/).map(function (s) { return s.replace(/\s+$/, ''); });
    function isLabel(s) { return LABELS.some(function (l) { return s.trim().indexOf(l) === 0; }); }
    function field(label, multi) {
      for (var i = 0; i < lines.length; i++) {
        var idx = lines[i].indexOf(label);
        if (idx < 0) continue;
        var rest = lines[i].slice(idx + label.length).replace(/^\s*(телефона)?[\s:]*/, '').trim();
        var out = rest ? [rest] : [];
        for (var j = i + 1; j < lines.length; j++) {
          var t = lines[j].trim();
          if (isLabel(t)) break;
          if (!t) { if (out.length && !multi) break; continue; }
          if (t === 'телефона') continue;
          out.push(t);
          if (!multi) break;
        }
        return out.join(multi ? '\n' : ' ').trim();
      }
      return '';
    }
    var num = (pageText.match(/Запрос на обслуживание:\s*(\d+)/) || [])[1] || '';
    var market = field('Выберите ваше местоположение'), p1 = field('Укажите ваш контактный номер'),
      p2 = field('Дополнительный контакт');
    var head = [num, market, p1, p2].filter(Boolean).join('\n');
    var desc = field('Описание запроса', true).replace(/\n/g, ' ').replace(/\s{2,}/g, ' ').trim();
    return { num: num, market: market, p1: p1, p2: p2, head: head, desc: desc };
  }

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function toast(msg, color) {
    var t = document.getElementById('zt-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'zt-toast';
      t.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:2147483647;padding:12px 18px;border-radius:8px;' +
        'color:#fff;font:600 15px Segoe UI,Arial,sans-serif;box-shadow:0 4px 20px rgba(0,0,0,.5);cursor:pointer';
      t.onclick = function () { t.remove(); };
      document.body.appendChild(t);
    }
    t.style.background = color;
    t.textContent = msg;
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.remove(); }, 4000);
  }

  function execCopy(plain, html) {
    function onCopy(e) { e.clipboardData.setData('text/plain', plain); e.clipboardData.setData('text/html', html); e.preventDefault(); }
    document.addEventListener('copy', onCopy);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.removeEventListener('copy', onCopy);
    return ok;
  }

  function copy(r) {
    var plain = r.head + (r.desc ? '\n\n' + r.desc : '');
    // каждая строка шапки — отдельный абзац, иначе Telegram затягивает шапку в цитату
    var html = '<html><body>' + r.head.split('\n').map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
      (r.desc ? '<p></p><blockquote><p>' + esc(r.desc) + '</p></blockquote>' : '') + '</body></html>';
    var done = function () { lastCopied = r.num; toast('Заявка ' + r.num + ' скопирована ✓', '#2e9d4a'); };
    var later = function () {
      // браузер не дал скопировать без клика — скопируем при первом клике/нажатии клавиши
      toast('Заявка ' + r.num + ': кликните по странице — и она скопируется', '#c77a12');
      var once = function () {
        document.removeEventListener('pointerdown', once, true);
        document.removeEventListener('keydown', once, true);
        if (execCopy(plain, html)) done();
      };
      document.addEventListener('pointerdown', once, true);
      document.addEventListener('keydown', once, true);
    };
    if (execCopy(plain, html)) return done();
    try {
      navigator.clipboard.write([new ClipboardItem({
        'text/plain': new Blob([plain], { type: 'text/plain' }),
        'text/html': new Blob([html], { type: 'text/html' })
      })]).then(done, function () { navigator.clipboard.writeText(plain).then(done, later); });
    } catch (e) { later(); }
  }

  function check() {
    if (!alive() || document.hidden || !document.body) return;
    var txt = document.body.textContent;
    if (txt.indexOf('Запрос на обслуживание') < 0 || txt.indexOf('Описание запроса') < 0) return;
    var r = parse(document.body.innerText);
    if (!r.num || r.num === lastCopied || !r.desc) return;
    lastCopied = r.num;
    remember(r);
    copy(r);
  }

  // история последних заявок (для меню на korzinka.leave.uz)
  function remember(r) {
    try {
      chrome.storage.local.get('hist', function (d) {
        var h = (d && d.hist || []).filter(function (z) { return z.num !== r.num; });
        h.unshift({ num: r.num, market: r.market, p1: r.p1, p2: r.p2, t: Date.now() });
        chrome.storage.local.set({ hist: h.slice(0, 15) });
      });
    } catch (e) {}
  }

  function ago(t) {
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'только что';
    if (m < 60) return m + ' мин назад';
    if (m < 1440) return Math.floor(m / 60) + ' ч назад';
    return Math.floor(m / 1440) + ' дн назад';
  }

  // korzinka.leave.uz: в форме «Новый заказ» показываем меню выбора заявки
  var FIELDS = ['of_req', 'of_mk', 'of_p1', 'of_p2'];
  function orderMenu() {
    var req = document.getElementById('of_req');
    if (!alive() || !req || req.dataset.ztDone === GEN) return;
    req.dataset.ztDone = GEN;
    var dlg = req.closest('dialog') || req.parentElement, h2 = dlg && dlg.querySelector('h2');
    if (h2 && h2.textContent.indexOf('Новый заказ') < 0) return;   // правку заказа не трогаем

    chrome.storage.local.get('hist', function (d) {
      var hist = (d && d.hist) || [];
      var before = {};                       // значения полей до вставки — для «Отменить»
      FIELDS.forEach(function (id) { var el = document.getElementById(id); before[id] = el ? el.value : ''; });

      var m = document.createElement('div');
      m.id = 'zt-menu';
      m.style.cssText = 'margin:6px 0 12px;padding:10px;border:1px solid #3d4a63;border-radius:10px;background:#141b2a;' +
        'font:13px Segoe UI,Arial,sans-serif;color:#dde';
      var bs = 'border:0;border-radius:6px;padding:6px 10px;cursor:pointer;font:600 12px Segoe UI,Arial,sans-serif;';
      var html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
        '<b>Какую заявку вставить?</b><span>' +
        '<button type="button" id="zt-undo" style="' + bs + 'background:#8a3b3b;color:#fff;display:none">Отменить вставку</button> ' +
        '<button type="button" id="zt-hide" title="Скрыть меню" style="' + bs + 'background:#333a48;color:#ccd">✕</button></span></div>';
      if (!hist.length) html += '<div style="color:#e9a23b">Нет сохранённых заявок — сначала откройте заявку в системе.</div>';
      html += '<div id="zt-list" style="max-height:190px;overflow:auto">';
      hist.forEach(function (z, i) {
        html += '<div data-i="' + i + '" class="zt-it" style="display:flex;gap:10px;align-items:center;padding:6px 8px;border-radius:6px;cursor:pointer;' +
          'background:#1c2538;margin-top:4px"><b style="color:#7fb0ff">' + esc(z.num) + '</b><span style="flex:1">' + esc(z.market || '—') +
          '</span><span style="color:#889;white-space:nowrap">' + ago(z.t) + '</span></div>';
      });
      m.innerHTML = html + '</div>';
      (h2 ? h2.after(m) : dlg.prepend(m));

      function setAll(vals) {
        FIELDS.forEach(function (id) {
          var el = document.getElementById(id);
          if (el) { el.value = vals[id] || ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
        });
      }
      var undo = m.querySelector('#zt-undo');
      m.querySelectorAll('.zt-it').forEach(function (row) {
        row.onmouseenter = function () { if (!row.dataset.sel) row.style.background = '#26324b'; };
        row.onmouseleave = function () { if (!row.dataset.sel) row.style.background = '#1c2538'; };
        row.onclick = function () {
          var z = hist[+row.dataset.i];
          setAll({ of_req: z.num, of_mk: z.market, of_p1: z.p1, of_p2: z.p2 });
          m.querySelectorAll('.zt-it').forEach(function (o) { delete o.dataset.sel; o.style.background = '#1c2538'; o.style.outline = ''; });
          row.dataset.sel = '1'; row.style.background = '#1f3b2a'; row.style.outline = '1px solid #2e9d4a';
          undo.style.display = '';
          toast('Вставлена заявка ' + z.num + ' ✓', '#2e9d4a');
          var d2 = document.getElementById('of_d'); if (d2) d2.focus();
        };
      });
      undo.onclick = function () {
        setAll(before);
        m.querySelectorAll('.zt-it').forEach(function (o) { delete o.dataset.sel; o.style.background = '#1c2538'; o.style.outline = ''; });
        undo.style.display = 'none';
        toast('Вставка отменена', '#555');
      };
      m.querySelector('#zt-hide').onclick = function () { m.remove(); };
    });
  }
  if (/(^|\.)leave\.uz$/.test(location.hostname)) {
    timer = setInterval(orderMenu, 500);
    orderMenu();
    return;
  }

  // страница заявки может подгружаться не сразу и меняться без перезагрузки — проверяем регулярно
  timer = setInterval(check, 1500);
  check();
})();
