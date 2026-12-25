(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function el(tag, props, kids) { var n = document.createElement(tag); Object.keys(props || {}).forEach(function (k) { if (k in n) n[k] = props[k]; else n.setAttribute(k, props[k]); }); (kids || []).forEach(function (c) { n.append(c); }); return n; }

  // Warn before leaving with unsaved changes.
  var dirty = false;
  document.addEventListener('input', function (e) { if (e.target.closest('[data-dirty]')) dirty = true; });
  addEventListener('beforeunload', function (e) { if (dirty) e.preventDefault(); });
  document.addEventListener('submit', function (e) {
    var b = e.submitter;
    if (b && b.dataset.confirm && !confirm(b.dataset.confirm)) { e.preventDefault(); return; }
    if (e.target.matches('[data-dirty]')) dirty = false;
  });

  // Publishing progress
  function poll() {
    if (!$('[data-running]')) return;
    setTimeout(function () {
      fetch('/admin/publish').then(function (r) { return r.json(); }).then(function (r) {
        if (r.state === 'running') return poll();
        $('#pub').innerHTML = r.bar || '<div class="pub ok" role="status"><span>Published. Your changes are on the website.</span><a href="/" target="_blank">View site</a></div>';
      }).catch(poll);
    }, 4000);
  }
  poll();

  // Images: shrink in the browser, upload, choose
  function shrink(file) {
    return createImageBitmap(file).then(function (b) {
      var k = Math.min(1, 1920 / Math.max(b.width, b.height)), c = el('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) });
      c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(function (x) { ok(x || file); }, 'image/webp', 0.86); });
    });
  }
  function upload(file) {
    return shrink(file).catch(function () { throw new Error('This file cannot be used. Please choose a JPG, PNG or WebP image.'); })
      .then(function (blob) { var f = new FormData(); f.append('file', blob, file.name); return fetch('/admin/media', { method: 'POST', body: f }); })
      .then(function (r) { return r.json(); }).then(function (r) { if (!r.ok) throw new Error(r.error); return r; });
  }
  function askFile(done) {
    var i = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
    i.onchange = function () { if (i.files[0]) upload(i.files[0]).then(done).catch(function (e) { alert(e.message || 'The upload failed. Please try again.'); }); };
    i.click();
  }
  function choose(done) {
    var grid = el('div', { className: 'pick' }), d = el('dialog', {}, [el('h2', { textContent: 'Choose an image', style: 'margin-top:0' })]);
    function pick(m) { d.close(); done(m); }
    var up = el('button', { type: 'button', textContent: 'Upload a new image' }), x = el('button', { type: 'button', className: 'btn ghost', textContent: 'Cancel' });
    up.onclick = function () { askFile(pick); }; x.onclick = function () { d.close(); }; d.onclose = function () { d.remove(); };
    d.append(up, ' ', x, grid); document.body.append(d); d.showModal();
    fetch('/admin/media').then(function (r) { return r.json(); }).then(function (ms) {
      ms.forEach(function (m) { var b = el('button', { type: 'button', title: m.name || '' }, [el('img', { src: m.src, alt: m.name || '', loading: 'lazy' })]); b.onclick = function () { pick(m); }; grid.append(b); });
    });
  }
  function assetSrc(v) { return !v ? '' : v.indexOf('/uploads/') === 0 ? '/admin/media/' + v.slice(9) : v[0] === '/' ? v : '/assets/' + v + (/^(review|icon)-/.test(v) ? '.svg' : '.webp'); }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return; var box = t.closest('[data-img]');
    function set(v, s) { var i = $('input', box), im = $('img', box); i.value = v; im.src = s; im.hidden = !v; $('[data-clear]', box).hidden = !v; dirty = true; i.dispatchEvent(new Event('input', { bubbles: true })); }
    if (t.matches('[data-choose]')) choose(function (m) { set(m.value, m.src); });
    if (t.matches('[data-clear]')) set('', '');
    if (t.matches('[data-replace]')) choose(function (m) { t.form.elements.image.value = m.value; t.form.submit(); });
    if (t.matches('[data-restore-img]')) t.form.elements.action.value = 'restore';
    if (t.matches('[data-upload]')) askFile(function () { location.reload(); });
    if (t.matches('[data-md]')) md(t.dataset.md);
    if (t.matches('[data-preview]')) preview(t);
  });

  // List editor
  $$('[data-list]').forEach(function (form) {
    var schema = JSON.parse($('[data-schema]', form).textContent), items = JSON.parse($('[data-items]', form).textContent), out = $('[data-out]', form);
    function field(f, it) {
      if (f.type === 'head') return el('h3', { className: 'wide fh', textContent: f.label });
      var v = it[f.k] == null ? '' : String(it[f.k]), i;
      if (f.type === 'image') {
        i = el('input', { type: 'hidden', value: v }); i.oninput = function () { it[f.k] = i.value; };
        return el('div', { className: 'wide' }, [el('b', { textContent: f.label }), el('div', { className: 'imgf', 'data-img': '' }, [i, el('img', { src: assetSrc(v), alt: '', hidden: !v }),
          el('button', { type: 'button', className: 'btn ghost', textContent: 'Choose image', 'data-choose': '' }), el('button', { type: 'button', className: 'btn ghost', textContent: 'Remove', 'data-clear': '', hidden: !v })])]);
      }
      if (f.type === 'check') { i = el('input', { type: 'checkbox', checked: v === 'yes' }); i.onchange = function () { it[f.k] = i.checked ? 'yes' : ''; }; return el('label', { className: 'ck wide' }, [i, el('span', { textContent: f.label })]); }
      if (f.type === 'select') {
        var opts = f.options.slice(); if (v && opts.indexOf(v) < 0) opts.push(v);
        i = el('select', {}, opts.map(function (o) { return el('option', { value: o, textContent: o || 'Not set' }); })); i.value = v || opts[0]; it[f.k] = i.value;
      } else if (f.type === 'long') i = el('textarea', { rows: 4, value: v, maxLength: 5000 });
      else i = el('input', { type: f.type === 'number' || f.type === 'date' || f.type === 'url' ? f.type : 'text', value: v, maxLength: 300 });
      if (f.type === 'number') { i.step = 'any'; i.min = 0; }
      i.oninput = function () { it[f.k] = i.value; };
      return el('label', { className: f.type === 'long' ? 'wide' : '' }, [f.label, i].concat(f.hint ? [el('small', { textContent: f.hint })] : []));
    }
    function btn(text, label, off, fn) { var b = el('button', { type: 'button', textContent: text, 'aria-label': label, title: label, disabled: off }); b.onclick = function () { fn(); dirty = true; draw(); }; return b; }
    var opened = new Set(schema.show >= 0 ? [items[schema.show]] : []), today = new Date().toLocaleDateString('en-CA');
    function state(it) { return it.open === 'no' ? ['Draft or closed', 'rejected'] : it.closing && it.closing < today ? ['Expired', 'rejected'] : ['Open', 'placed']; }
    function draw() {
      out.replaceChildren.apply(out, items.map(function (it, n) {
        var head = [el('b', { textContent: schema.jobs ? (it.title || 'New job') + (it.city || it.country ? ', ' + [it.city, it.country].filter(Boolean).join(', ') : '') : String(n + 1) })], shut = schema.jobs && !opened.has(it);
        if (schema.jobs) {
          var st = state(it); head.push(el('span', { className: 'badge ' + st[1], textContent: st[0] }));
          if (it.id) head.push(el('small', { textContent: it.id }));
          var ed = el('button', { type: 'button', textContent: shut ? 'Edit' : 'Close', 'aria-expanded': String(!shut) }); ed.onclick = function () { if (shut) opened.add(it); else opened.delete(it); draw(); }; head.push(ed);
          head.push(btn('Copy', 'Copy this job', false, function () { var c = Object.assign({}, it, { id: '', slug: '', updated: '', posted: '', open: 'no' }); items.splice(n + 1, 0, c); opened.add(c); }));
        }
        if (!schema.fixed) head.push(
          btn('↑', 'Move up', n === 0, function () { items.splice(n - 1, 0, items.splice(n, 1)[0]); }),
          btn('↓', 'Move down', n === items.length - 1, function () { items.splice(n + 1, 0, items.splice(n, 1)[0]); }),
          btn('Remove', 'Remove item ' + (n + 1), false, function () { items.splice(n, 1); }));
        return el('div', { className: 'item' }, [el('div', { className: 'head' }, head), el('div', { className: 'flds', hidden: shut }, shut ? [] : schema.fields.filter(function (f) { return f.type !== 'hidden'; }).map(function (f) { return field(f, it); }))]);
      }));
      if (schema.fixed) return;
      if (!items.length) out.append(el('div', { className: 'empty', textContent: 'Nothing here yet.' }));
      var add = el('button', { type: 'button', className: 'btn ghost', textContent: '+ ' + schema.add });
      add.onclick = function () { addItem({}); };
      function addItem(o) { items.push(o); opened.add(o); dirty = true; draw(); $$('.item', out).pop().scrollIntoView({ block: 'start' }); }
      out.append(add);
      if (schema.jobs) { var ex = el('button', { type: 'button', className: 'btn ghost', textContent: 'Start from an example', style: 'margin-left:8px' }); ex.onclick = function () { addItem(Object.assign({}, schema.example)); }; out.append(ex); }
    }
    draw();
    form.addEventListener('submit', function () { form.elements.items.value = JSON.stringify(items); });
  });

  // On a phone the menu is one scrolling row: show the open section
  var nav = $(".nav"), cur = $(".nav a.on"); if (cur && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = cur.offsetLeft - nav.offsetLeft - 20;

  // Chart details on hover, touch and keyboard focus
  var tip = el('div', { className: 'tip', role: 'status', hidden: true }, [el('b', {}), el('span', {})]);
  function showTip(e) {
    var c = e.target.closest && e.target.closest('.col'); tip.hidden = !c; if (!c) return;
    if (!tip.isConnected) document.body.append(tip);
    tip.firstChild.textContent = c.dataset.tip; tip.lastChild.textContent = c.dataset.day;
    var r = c.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = Math.max(6, r.top - tip.offsetHeight - 4) + 'px';
  }
  if ($('.chart')) ['pointerover', 'focusin'].forEach(function (n) { document.addEventListener(n, showTip); });

  // Page text editor
  function md(kind) {
    var t = $('#body'), s = t.selectionStart, e = t.selectionEnd, sel = t.value.slice(s, e);
    function put(x) { t.focus(); t.setRangeText(x, s, e, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); }
    var gap = s && t.value.slice(0, s).slice(-2) !== '\n\n' ? '\n\n' : '';
    if (kind === 'h2') put(gap + '## ' + (sel || 'Section heading') + '\n\n');
    if (kind === 'h3') put(gap + '### ' + (sel || 'Small heading') + '\n\n');
    if (kind === 'b') put('**' + (sel || 'bold text') + '**');
    if (kind === 'i') put('*' + (sel || 'italic text') + '*');
    if (kind === 'ul') put(gap + (sel || 'First point\nSecond point').split('\n').filter(Boolean).map(function (l) { return '- ' + l; }).join('\n') + '\n\n');
    if (kind === 'a') { var u = prompt('Page address or full link', '/contact'); if (u) put('[' + (sel || 'link text') + '](' + u.trim().replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29') + ')'); }
    if (kind === 'img') choose(function (m) { var alt = prompt('Describe the picture in a few words', '') || ''; put(gap + '![' + alt.replace(/[\[\]]/g, '') + '](' + m.value + ')\n\n'); });
    if (kind === 'faq' && t.dir === 'rtl') put(gap + '## الأسئلة الشائعة\n\n### السؤال الأول؟\n\nالإجابة.\n\n### السؤال الثاني؟\n\nالإجابة.\n\n');
    else if (kind === 'faq') put(gap + '## Frequently asked questions\n\n### First question?\n\nAnswer.\n\n### Second question?\n\nAnswer.\n\n');
  }
  function preview(b) {
    var p = $('#preview'); if (!p.hidden) { p.hidden = true; b.textContent = 'Preview'; return; }
    fetch('/admin/preview', { method: 'POST', body: new URLSearchParams({ body: $('#body').value }) }).then(function (r) { return r.text(); })
      .then(function (h) { p.innerHTML = h; p.hidden = false; b.textContent = 'Close preview'; p.scrollIntoView({ block: 'nearest' }); });
  }
  $$('[data-count]').forEach(function (i) {
    var max = +i.dataset.count, o = el('small', {}); i.after(o);
    function up() { o.textContent = i.value.length + ' letters' + (i.value.length > max ? '. Google may cut it after about ' + max + '.' : ''); }
    i.addEventListener('input', up); up();
  });
})();
