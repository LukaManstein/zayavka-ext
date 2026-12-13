// Автоматически копирует заявку в буфер, как только она открылась на странице.
(function () {
  var LABELS = ['Выберите ваше местоположение', 'Укажите ваш контактный номер', 'Дополнительный контакт',
    'Что случилось', 'Работа остановлена', 'Ваше устройство', 'Описание запроса', 'Прикрепить файлы'];
  var lastCopied = '';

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
    var html = esc(r.head).replace(/\n/g, '<br>') + (r.desc ? '<blockquote>' + esc(r.desc) + '</blockquote>' : '');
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
    if (document.hidden || !document.body) return;
    var txt = document.body.textContent;
    if (txt.indexOf('Запрос на обслуживание') < 0 || txt.indexOf('Описание запроса') < 0) return;
    var r = parse(document.body.innerText);
    if (!r.num || r.num === lastCopied || !r.desc) return;
    lastCopied = r.num;
    // запоминаем заявку для автозаполнения формы «Новый заказ» на korzinka.leave.uz
    try { chrome.storage.local.set({ last: { num: r.num, market: r.market, p1: r.p1, p2: r.p2, t: Date.now() } }); } catch (e) {}
    copy(r);
  }

  // korzinka.leave.uz: форма «Новый заказ» — вставляем номер заявки, маркет и телефоны
  function fillOrder() {
    var req = document.getElementById('of_req');
    if (!req || req.dataset.ztDone) return;
    req.dataset.ztDone = '1';
    // только новый заказ, не правка существующего
    var box = req.closest('dialog') || req.parentElement, h2 = box && box.querySelector('h2');
    if (h2 && h2.textContent.indexOf('Новый заказ') < 0) return;
    chrome.storage.local.get('last', function (d) {
      var z = d && d.last;
      if (!z) return toast('Нет скопированной заявки — сначала откройте её в системе', '#c77a12');
      var map = { of_req: z.num, of_mk: z.market, of_p1: z.p1, of_p2: z.p2 }, n = 0;
      Object.keys(map).forEach(function (id) {
        var el = document.getElementById(id);
        if (el && !el.value && map[id]) { el.value = map[id]; el.dispatchEvent(new Event('input', { bubbles: true })); n++; }
      });
      if (n) toast('Вставлена заявка ' + z.num + ' ✓', '#2e9d4a');
      var d2 = document.getElementById('of_d'); if (d2) d2.focus();
    });
  }
  if (/(^|\.)leave\.uz$/.test(location.hostname)) {
    setInterval(fillOrder, 500);
    return;
  }

  // страница заявки может подгружаться не сразу и меняться без перезагрузки — проверяем регулярно
  setInterval(check, 1500);
  check();
})();
