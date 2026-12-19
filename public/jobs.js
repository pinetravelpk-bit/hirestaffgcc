// Job board: filters, side panel, saved jobs, sharing, closing dates and the application form.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var DAY = 864e5, KEY = 'hsg-saved-jobs';
  function saved() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function days(d) { return Math.max(0, Math.floor((Date.now() - Date.parse(d + 'T00:00:00+04:00')) / DAY)); }
  function closed(n) { return !!n.dataset.closes && Date.parse(n.dataset.closes) < Date.now(); }

  function refresh(root) {
    $$('[data-ago]', root).forEach(function (t) { var n = days(t.getAttribute('datetime')); t.title = t.textContent; t.textContent = n === 0 ? 'Posted today' : n === 1 ? 'Posted yesterday' : n < 30 ? 'Posted ' + n + ' days ago' : 'Posted 30+ days ago'; t.removeAttribute('data-ago'); });
    var s = saved();
    $$('[data-save]', root).forEach(function (b) { var on = s.indexOf(b.dataset.save) > -1, t = $('span', b); b.setAttribute('aria-pressed', on); if (t) t.textContent = on ? 'Saved' : 'Save'; });
    $$('.jb-detail', root).forEach(function (d) { if (closed(d)) { $('.jb-closed', d).hidden = false; $('.jb-actions .btn', d).hidden = true; } });
  }
  refresh(document);
  var apply = $('.jb-apply');
  if (apply && closed(apply)) { apply.innerHTML = '<h2>Applications are closed</h2><p>This vacancy has reached its closing date.</p><a class="btn gold" href="/jobs">See open jobs ➜</a>'; var st = $('.jb-sticky'); if (st) st.remove(); }
  $$('.jb-similar .jb-item').forEach(function (i) { if (closed(i)) i.remove(); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-save]');
    if (b) { var s = saved(), i = s.indexOf(b.dataset.save); if (i > -1) s.splice(i, 1); else s.push(b.dataset.save); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (x) {} refresh(document); if (board) filter(); return; }
    var sh = e.target.closest('[data-share]');
    if (sh) {
      var url = location.origin + sh.dataset.share, t = $('span', sh);
      if (navigator.share) navigator.share({ title: sh.dataset.title, url: url }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { t.textContent = 'Link copied'; setTimeout(function () { t.textContent = 'Share'; }, 2000); }).catch(function () { prompt('Copy this link', url); });
      else prompt('Copy this link', url);
    }
  });

  /* ---- board ---- */
  var board = $('[data-board]');
  if (board) {
    var form = $('.jb-filters', board), pane = $('.jb-pane', board), items = $$('.jb-item', board), wide = matchMedia('(min-width:960px)'), cache = {}, current = '';
    items = items.filter(function (i) { if (closed(i)) { i.remove(); return false; } return true; });
    var first = $('.jb-detail', pane); if (first) cache[first.dataset.job] = first;
    var names = ['q', 'country', 'city', 'category', 'type', 'days'], savedBtn = $('[data-saved]', form);
    var open = function (item) {
      var id = item.dataset.job; current = id;
      items.forEach(function (i) { var on = i === item; i.classList.toggle('on', on); if (on) $('.jb-card', i).setAttribute('aria-current', 'true'); else $('.jb-card', i).removeAttribute('aria-current'); });
      if (!wide.matches) return;
      var put = function (d) { if (current !== id) return; refresh(d.parentNode || d); pane.replaceChildren(d); refresh(pane); pane.scrollTop = 0; };
      if (cache[id]) return put(cache[id]);
      var href = $('.jb-card', item).href; pane.classList.add('load');
      fetch(href).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (h) {
        var d = new DOMParser().parseFromString(h, 'text/html').querySelector('.jb-detail'), h1 = d.querySelector('h1'), h2 = document.createElement('h2');
        h2.textContent = h1.textContent; h1.replaceWith(h2); cache[id] = document.adoptNode(d); put(cache[id]);
      }).catch(function () { if (current === id) pane.innerHTML = '<p class="jb-empty">This job could not be loaded here. <a href="' + href + '">Open the job page</a></p>'; }).then(function () { pane.classList.remove('load'); });
    };
    var filter = function () {
      var v = {}; names.forEach(function (n) { v[n] = form.elements[n] ? form.elements[n].value.trim() : ''; });
      var words = v.q.toLowerCase().split(/\s+/).filter(Boolean), only = savedBtn.getAttribute('aria-pressed') === 'true', s = saved();
      var shown = items.filter(function (i) {
        var d = i.dataset, ok = words.every(function (w) { return d.text.indexOf(w) > -1; }) && ['country', 'city', 'category', 'type'].every(function (k) { return !v[k] || d[k] === v[k]; }) && (!v.days || days(d.posted) <= +v.days) && (!only || s.indexOf(d.job) > -1);
        i.hidden = !ok; return ok;
      });
      $('.jb-count', board).innerHTML = '<b>' + shown.length + '</b> ' + (shown.length === 1 ? 'job' : 'jobs');
      $('.jb-split', board).hidden = !shown.length; $('.jb-empty', board).hidden = !!shown.length;
      $('[data-clear-filters]', form).hidden = !only && !names.some(function (n) { return v[n]; });
      $$('select', form).forEach(function (x) { x.parentNode.classList.toggle('on', !!x.value); });
      if (shown.length && !shown.some(function (i) { return i.dataset.job === current; })) open(shown[0]);
      var q = new URLSearchParams(); names.forEach(function (n) { if (v[n]) q.set(n, v[n]); });
      history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
    };
    var qs = new URLSearchParams(location.search); names.forEach(function (n) { var el = form.elements[n]; if (el && qs.get(n)) { el.value = qs.get(n); if (el.tagName === 'SELECT' && el.selectedIndex < 0) el.value = ''; } });
    form.addEventListener('input', filter);
    savedBtn.addEventListener('click', function () { savedBtn.setAttribute('aria-pressed', savedBtn.getAttribute('aria-pressed') !== 'true'); filter(); });
    $('[data-clear-filters]', form).addEventListener('click', function () { form.reset(); savedBtn.setAttribute('aria-pressed', 'false'); filter(); form.elements.q.focus(); });
    board.addEventListener('click', function (e) {
      var a = e.target.closest('.jb-card'); if (!a || !wide.matches || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault(); open(a.closest('.jb-item'));
    });
    wide.addEventListener('change', function () { var i = items.filter(function (x) { return x.dataset.job === current; })[0]; if (i) open(i); });
    filter();
  }

  /* ---- application ---- */
  var f = $('[data-apply]');
  if (f) f.addEventListener('submit', function (e) {
    e.preventDefault();
    var b = $('[type=submit]', f), err = $('.jb-err', f), data = {}; new FormData(f).forEach(function (v, k) { data[k] = v; }); delete data.consent;
    data.type = 'job application'; data.role = f.dataset.title; data.vacancy = f.dataset.vacancy; data.page = location.pathname;
    b.disabled = true; err.textContent = '';
    fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) throw new Error(r.error);
      var box = document.createElement('div'); box.className = 'jb-done'; box.tabIndex = -1;
      box.innerHTML = '<b>Application sent</b><p>Thank you. Our team will review it and contact you if you are shortlisted.</p>'; f.replaceWith(box); box.focus(); var s = $('.jb-sticky'); if (s) s.remove();
    }).catch(function (x) { b.disabled = false; err.textContent = x instanceof SyntaxError || x instanceof TypeError || !x.message ? 'Your application was not sent. Please check your connection and try again.' : x.message; });
  });
})();
