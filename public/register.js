(function () {
  var form = document.getElementById('rg-form');
  if (!form) return;
  var steps = [].slice.call(form.querySelectorAll('.rg-step'));
  var navItems = [].slice.call(document.querySelectorAll('.rg-steps li'));
  var back = form.querySelector('.rg-back'), next = form.querySelector('.rg-next'), submit = form.querySelector('.rg-submit');
  var errBox = form.querySelector('.rg-errors'), saved = form.querySelector('.rg-saved');
  var DRAFT = 'hsg-profile-draft-v1', HID = '.rg-when[hidden], .rg-f[hidden]';
  var cur = 0, reached = 0;
  var photos = [], video = null, cv = null;
  var PHOTO_MAX = 5, PHOTO_MIN = 3, VIDEO_MAX = 200 * 1048576, CV_MAX = 10 * 1048576;

  function $(s, r) { return (r || form).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || form).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mb(n) { return (n / 1048576).toFixed(1) + ' MB'; }

  /* ---------- steps ---------- */
  function show(i) {
    cur = i; reached = Math.max(reached, i);
    steps.forEach(function (s, n) { s.hidden = n !== i; });
    navItems.forEach(function (li, n) { li.classList.toggle('on', n === i); li.classList.toggle('done', n < reached || (n < i)); li.tabIndex = n <= reached ? 0 : -1; });
    back.hidden = i === 0; next.hidden = i === steps.length - 1; submit.hidden = i !== steps.length - 1;
    if (i === steps.length - 1) buildReview();
    errors([]);
    var top = document.querySelector('.rg-steps').getBoundingClientRect().top + scrollY - 20;
    if (scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
  }
  function errors(list) {
    errBox.hidden = !list.length;
    errBox.innerHTML = list.length ? '<b>Please fix the following:</b><ul>' + list.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' : '';
    if (list.length) errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function labelOf(el) {
    if (el.closest('.rg-consent')) return el.name === 'consent' ? 'Consent to store and share your profile' : 'Declaration that your details are true';
    var f = el.closest('.rg-f'); var t = f && (f.querySelector(':scope > legend') || f.querySelector(':scope > span'));
    return t ? t.textContent.replace('*', '').trim() : el.name;
  }
  function validateStep(i) {
    var list = [], first = null;
    $$('input,select,textarea', steps[i]).forEach(function (el) {
      if (el.closest(HID) || el.closest('template') || el.type === 'file') return;
      if (el.type === 'radio') {
        if (el.required && !$$('input[name="' + el.name + '"]:checked', steps[i]).length) { list.push(labelOf(el) + ' is required'); first = first || el; }
        return;
      }
      if (!el.checkValidity()) {
        list.push(labelOf(el) + (el.validity.valueMissing ? ' is required' : ': ' + el.validationMessage));
        el.classList.add('rg-bad'); first = first || el;
      } else el.classList.remove('rg-bad');
    });
    $$('[data-required-group]', steps[i]).forEach(function (g) {
      if (!g.querySelector('input:checked')) { list.push(g.querySelector('legend').textContent.replace('*', '').trim() + ': choose at least one'); first = first || g.querySelector('input'); }
    });
    var dob = form.elements.dob;
    if (i === 0 && dob.value) {
      var age = (Date.now() - Date.parse(dob.value)) / 31557600000;
      if (age < 18 || age > 70) { list.push('Date of birth: you must be between 18 and 70 years old'); first = first || dob; }
    }
    if (i === 0 && form.elements.phone.value && !/^[+\d][\d\s()-]{6,20}$/.test(form.elements.phone.value)) { list.push('Phone number is not valid'); first = first || form.elements.phone; }
    if (i === 4) {
      if (photos.length < PHOTO_MIN) list.push('Please add at least ' + PHOTO_MIN + ' photos (you have ' + photos.length + ')');
    }
    // Hidden fields inside a list (dedupe for radio)
    list = list.filter(function (v, n) { return list.indexOf(v) === n; });
    errors(list);
    if (first && first.focus) first.focus({ preventScroll: true });
    return !list.length;
  }
  next.addEventListener('click', function () { if (validateStep(cur)) { show(cur + 1); saveDraft(); } });
  back.addEventListener('click', function () { show(cur - 1); });
  navItems.forEach(function (li, n) {
    function go() { if (n <= reached && (n < cur || validateStep(cur))) show(n); }
    li.addEventListener('click', go);
    li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  /* ---------- conditional blocks ---------- */
  function conditions() {
    $$('[data-when]').forEach(function (b) {
      var p = b.dataset.when.split('='); var on = $$('input[name="' + p[0] + '"]:checked').some(function (x) { return x.value === p[1]; });
      b.hidden = !on;
    });
    var pass = form.elements.passport_status.value; var exp = form.elements.passport_expiry.closest('.rg-f');
    exp.hidden = pass !== 'Yes, valid passport';
    form.elements.passport_expiry.required = pass === 'Yes, valid passport';
  }
  form.addEventListener('change', conditions);

  /* ---------- work history repeater ---------- */
  var rep = $('[data-repeat="work_history"]'), repItems = $('.rg-items', rep), tpl = $('template', rep);
  function addJob(values) {
    if (repItems.children.length >= Number(rep.dataset.max)) return;
    var node = tpl.content.firstElementChild.cloneNode(true);
    $$('[data-k]', node).forEach(function (el) { el.removeAttribute('name'); if (values && values[el.dataset.k]) el.value = values[el.dataset.k]; });
    node.querySelector('.rg-remove').addEventListener('click', function () { node.remove(); repCount(); saveDraft(); });
    repItems.appendChild(node); repCount();
  }
  function repCount() { $('.rg-add', rep).hidden = repItems.children.length >= Number(rep.dataset.max); $$('.rg-item', rep).forEach(function (it, n) { it.dataset.n = 'Job ' + (n + 1); }); }
  $('.rg-add', rep).addEventListener('click', function () { addJob(); });
  function jobs() {
    return $$('.rg-item', rep).map(function (it) { var o = {}; $$('[data-k]', it).forEach(function (el) { o[el.dataset.k] = el.value.trim(); }); return o; })
      .filter(function (o) { return Object.keys(o).some(function (k) { return o[k]; }); });
  }

  /* ---------- languages ---------- */
  var langBox = $('.rg-langs'), langRows = $('.rg-lang-rows', langBox), LEVELS = JSON.parse(langBox.dataset.levels);
  function addLang(v) {
    v = v || {};
    var row = document.createElement('div'); row.className = 'rg-lang';
    var selects = ['speak', 'read', 'write'].map(function (k) { return '<select data-k="' + k + '" aria-label="' + k + '">' + LEVELS.map(function (l) { return '<option' + (v[k] === l ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select>'; }).join('');
    row.innerHTML = '<input data-k="language" placeholder="Language" maxlength="40" value="' + esc(v.language || '') + '">' + selects + '<button type="button" aria-label="Remove language">✕</button>';
    row.querySelector('button').addEventListener('click', function () { row.remove(); saveDraft(); });
    langRows.appendChild(row);
  }
  $('.rg-add-lang', langBox).addEventListener('click', function () { if (langRows.children.length < 8) addLang(); });
  function langs() {
    return $$('.rg-lang', langBox).map(function (r) { var o = {}; $$('[data-k]', r).forEach(function (el) { o[el.dataset.k] = el.value.trim(); }); return o; }).filter(function (o) { return o.language; });
  }

  /* ---------- photos ---------- */
  var thumbs = $('.rg-thumbs'), countP = $('.rg-count');
  function renderPhotos() {
    thumbs.innerHTML = '';
    photos.forEach(function (f, n) {
      var d = document.createElement('div'); d.className = 'rg-thumb';
      var url = URL.createObjectURL(f);
      d.innerHTML = '<img alt="Photo ' + (n + 1) + '"><span>' + (n === 0 ? 'Main photo' : 'Photo ' + (n + 1)) + '</span><button type="button" aria-label="Remove photo">✕</button>' + (n ? '<button type="button" class="rg-main-btn">Make main</button>' : '');
      d.querySelector('img').src = url;
      d.querySelector('button').addEventListener('click', function () { photos.splice(n, 1); renderPhotos(); });
      var m = d.querySelector('.rg-main-btn'); if (m) m.addEventListener('click', function () { photos.unshift(photos.splice(n, 1)[0]); renderPhotos(); });
      thumbs.appendChild(d);
    });
    countP.textContent = photos.length + ' of ' + PHOTO_MAX + ' photos added' + (photos.length < PHOTO_MIN ? ' — add at least ' + (PHOTO_MIN - photos.length) + ' more' : '');
    countP.classList.toggle('ok', photos.length >= PHOTO_MIN);
    $('#rg-photos').closest('.rg-drop').hidden = photos.length >= PHOTO_MAX;
  }
  // Shrink large phone photos before upload so they upload quickly.
  function shrink(file) {
    return new Promise(function (resolve) {
      if (!window.createImageBitmap || file.size < 1.2 * 1048576) return resolve(file);
      createImageBitmap(file).then(function (bmp) {
        var s = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
        var c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        c.toBlob(function (b) { resolve(b && b.size < file.size ? new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', 0.86);
      }).catch(function () { resolve(file); });
    });
  }
  function addPhotos(files) {
    var list = [].slice.call(files).filter(function (f) { return /^image\/(jpeg|png|webp)$/.test(f.type); });
    var bad = files.length - list.length;
    list = list.slice(0, PHOTO_MAX - photos.length);
    Promise.all(list.map(shrink)).then(function (out) {
      var msgs = [];
      out.forEach(function (f) { if (f.size > 8 * 1048576) msgs.push(f.name + ' is larger than 8 MB'); else photos.push(f); });
      if (bad) msgs.push(bad + ' file(s) skipped: photos must be JPG, PNG or WebP');
      renderPhotos(); if (msgs.length) errors(msgs);
    });
  }
  $('#rg-photos').addEventListener('change', function (e) { addPhotos(e.target.files); e.target.value = ''; });

  /* ---------- video & cv ---------- */
  var vPrev = $('.rg-video-preview');
  function renderVideo() {
    vPrev.innerHTML = '';
    $('#rg-video').closest('.rg-drop').hidden = !!video;
    if (!video) return;
    vPrev.innerHTML = '<video controls preload="metadata"></video><p>' + esc(video.name) + ' · ' + mb(video.size) + ' <button type="button">Remove video</button></p>';
    vPrev.querySelector('video').src = URL.createObjectURL(video);
    vPrev.querySelector('button').addEventListener('click', function () { video = null; renderVideo(); });
  }
  $('#rg-video').addEventListener('change', function (e) {
    var f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!/^video\/(mp4|quicktime|webm)$/.test(f.type) && !/\.(mp4|mov|webm)$/i.test(f.name)) return errors(['Video must be MP4, MOV or WebM']);
    if (f.size > VIDEO_MAX) return errors(['Video is ' + mb(f.size) + '. The limit is 200 MB — please record a shorter video (under 2 minutes).']);
    video = f; errors([]); renderVideo();
  });
  var cvName = $('.rg-cv-name');
  function renderCv() {
    $('#rg-cv').closest('.rg-drop').hidden = !!cv;
    cvName.innerHTML = cv ? esc(cv.name) + ' · ' + mb(cv.size) + ' <button type="button">Remove</button>' : '';
    if (cv) cvName.querySelector('button').addEventListener('click', function () { cv = null; renderCv(); });
  }
  $('#rg-cv').addEventListener('change', function (e) {
    var f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!/\.(pdf|docx?)$/i.test(f.name)) return errors(['CV must be a PDF or Word file']);
    if (f.size > CV_MAX) return errors(['CV file is larger than 10 MB']);
    cv = f; errors([]); renderCv();
  });
  $$('.rg-drop').forEach(function (d) {
    d.addEventListener('dragover', function (e) { e.preventDefault(); d.classList.add('over'); });
    d.addEventListener('dragleave', function () { d.classList.remove('over'); });
    d.addEventListener('drop', function (e) {
      e.preventDefault(); d.classList.remove('over');
      var input = d.querySelector('input');
      if (input.id === 'rg-photos') addPhotos(e.dataTransfer.files);
      else { var dt = new DataTransfer(); dt.items.add(e.dataTransfer.files[0]); input.files = dt.files; input.dispatchEvent(new Event('change')); }
    });
  });

  /* ---------- draft (text only; files cannot be saved) ---------- */
  function saveDraft() {
    try {
      var o = {};
      $$('input[name],select[name],textarea[name]').forEach(function (el) {
        if (el.type === 'file' || el.name === 'website' || el.name === 'consent' || el.name === 'declaration' || el.closest('template')) return;
        if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked) (o[el.name] = o[el.name] || []).push(el.value); }
        else o[el.name] = el.value;
      });
      o._jobs = jobs(); o._langs = langs();
      localStorage.setItem(DRAFT, JSON.stringify(o));
      saved.textContent = 'Draft saved on this device';
    } catch (e) { /* storage full or blocked */ }
  }
  function loadDraft() {
    var o; try { o = JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch (e) { o = null; }
    if (!o) { addJob(); ['English', 'Arabic'].forEach(function (l) { addLang({ language: l }); }); return; }
    Object.keys(o).forEach(function (k) {
      if (k[0] === '_') return;
      var els = $$('[name="' + k + '"]');
      els.forEach(function (el) {
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = [].concat(o[k]).indexOf(el.value) > -1;
        else el.value = o[k];
      });
    });
    (o._jobs && o._jobs.length ? o._jobs : [null]).forEach(addJob);
    (o._langs && o._langs.length ? o._langs : [{ language: 'English' }]).forEach(addLang);
    saved.textContent = 'Draft restored — photos and video need to be added again';
  }
  var t; form.addEventListener('input', function () { clearTimeout(t); t = setTimeout(saveDraft, 600); });
  form.addEventListener('change', function () { clearTimeout(t); t = setTimeout(saveDraft, 300); });

  /* ---------- review ---------- */
  function val(name) {
    var els = $$('[name="' + name + '"]'); if (!els.length) return '';
    if (els[0].type === 'checkbox' || els[0].type === 'radio') return els.filter(function (e) { return e.checked; }).map(function (e) { return e.value; }).join(', ');
    return els[0].value.trim();
  }
  function buildReview() {
    var html = '';
    steps.slice(0, 5).forEach(function (s, n) {
      var rows = [];
      $$('.rg-f', s).forEach(function (f) {
        if (f.closest(HID) || f.closest('template') || f.closest('.rg-item')) return;
        var el = f.querySelector('[name]'); if (!el || el.type === 'file') return;
        var v = val(el.name); if (v) rows.push('<dt>' + esc(labelOf(el)) + '</dt><dd>' + esc(v) + '</dd>');
      });
      if (n === 2) jobs().forEach(function (j, k) { rows.push('<dt>Job ' + (k + 1) + '</dt><dd>' + esc([j.position, j.employer, j.country, [j.from, j.to || 'now'].filter(Boolean).join(' – ')].filter(Boolean).join(' · ')) + '</dd>'); });
      if (n === 3) langs().forEach(function (l) { rows.push('<dt>' + esc(l.language) + '</dt><dd>Speak ' + esc(l.speak) + ', read ' + esc(l.read) + ', write ' + esc(l.write) + '</dd>'); });
      if (n === 4) rows.unshift('<dt>Photos</dt><dd>' + photos.length + '</dd><dt>Intro video</dt><dd>' + (video ? esc(video.name) : 'None') + '</dd><dt>CV file</dt><dd>' + (cv ? esc(cv.name) : 'None') + '</dd>');
      html += '<div class="rg-rv"><h3>' + esc(navItems[n].querySelector('span').textContent) + ' <button type="button" data-go="' + n + '">Edit</button></h3><dl>' + rows.join('') + '</dl></div>';
    });
    var box = $('.rg-review'); box.innerHTML = html;
    $$('[data-go]', box).forEach(function (b) { b.addEventListener('click', function () { show(Number(b.dataset.go)); }); });
  }

  /* ---------- submit ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validateStep(cur)) return;
    for (var i = 0; i < 5; i++) if (!validateStep(i)) { show(i); validateStep(i); return; }
    var fd = new FormData();
    $$('input[name],select[name],textarea[name]').forEach(function (el) {
      if (el.type === 'file' || el.closest('template') || el.closest(HID)) return;
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      if (el.value !== '') fd.append(el.name, el.value);
    });
    fd.append('work_history', JSON.stringify(jobs()));
    fd.append('languages', JSON.stringify(langs()));
    photos.forEach(function (p) { fd.append('photos', p, p.name); });
    if (video) fd.append('video', video, video.name);
    if (cv) fd.append('cv', cv, cv.name);

    var prog = $('.rg-progress'), bar = $('span', prog), pct = $('b', prog);
    prog.hidden = false; submit.disabled = back.disabled = true; errors([]);
    var xhr = new XMLHttpRequest();
    xhr.open('POST', window.HIRESTAFF_PROFILE_API || form.dataset.endpoint);
    xhr.upload.onprogress = function (ev) { if (ev.lengthComputable) { var p = Math.round(ev.loaded / ev.total * 100); bar.style.width = p + '%'; pct.textContent = p + '%'; } };
    xhr.onload = function () {
      var r; try { r = JSON.parse(xhr.responseText); } catch (x) { r = {}; }
      prog.hidden = true; submit.disabled = back.disabled = false;
      if (xhr.status === 200 && r.ok) {
        try { localStorage.removeItem(DRAFT); } catch (x) {}
        form.hidden = true; document.querySelector('.rg-steps').hidden = true;
        var done = document.querySelector('.rg-done'); done.hidden = false; done.querySelector('.rg-ref').textContent = r.ref;
        done.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (xhr.status === 413) errors(['Your files are too large to upload together. Please use a shorter video.']);
      else errors(r.errors || [r.error || 'Something went wrong (' + xhr.status + '). Please try again.']);
    };
    xhr.onerror = function () { prog.hidden = true; submit.disabled = back.disabled = false; errors(['Upload failed. Please check your internet connection and try again.']); };
    xhr.send(fd);
  });

  loadDraft(); conditions(); renderPhotos(); renderVideo(); renderCv(); show(0);
})();
// "Apply now" links pass the vacancy title.
(function(){var j=new URLSearchParams(location.search).get('job'),i=document.querySelector('input[name="job_title"]');if(j&&i&&!i.value)i.value=j.slice(0,100);})();
