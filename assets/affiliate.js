/* مشهد — أزرار «اتفرج عليه» (روابط عمولة)
   كل اللينكات بتتقرأ من data/affiliate-links.json — تعدّل الملف من غير كود.
   أي لينك فاضي = الزرار مايظهرش. */
(function () {
  'use strict';

  var script = document.currentScript || (function () {
    var all = document.getElementsByTagName('script');
    return all[all.length - 1];
  })();

  var base = (script && script.src) ? script.src.replace(/assets\/affiliate\.js.*$/, '') : '/';

  if (!/\/work\//.test(location.pathname)) return;

  var slug = (location.pathname.split('/').pop() || '').replace(/\.html?$/i, '');
  if (!slug) return;

  var ORDER = ['shahid', 'starzplay', 'prime'];

  function txt(v) { return v == null ? '' : String(v); }

  function chip(key, p, url) {
    var a = document.createElement('a');
    a.className = 'wchip';
    a.href = url;
    a.target = '_blank';
    a.rel = 'sponsored nofollow noopener';
    a.setAttribute('data-aff', key);
    a.innerHTML = txt(p.label) + (p.sub ? '<small>' + txt(p.sub) + '</small>' : '');
    return a;
  }

  function upgrade(a, key, url) {
    a.href = url;
    a.target = '_blank';
    a.rel = 'sponsored nofollow noopener';
    a.setAttribute('data-aff', key);
    return a;
  }

  function apply(cfg) {
    var programs = cfg.programs || {};
    var perWork = (cfg.works && cfg.works[slug]) || {};

    var watch = document.querySelector('.watch');
    var naEl = document.querySelector('.na');
    var naDone = false;
    var created = false;

    var plan = [];
    for (var i = 0; i < ORDER.length; i++) {
      var key = ORDER[i];
      var p = programs[key];
      if (!p) continue;
      var hasOwn = Object.prototype.hasOwnProperty.call(perWork, key);
      var own = hasOwn ? txt(perWork[key]).trim() : '';
      /* مفتاح مكتوب بقيمة فاضية = إخفاء كامل للزرار على العمل ده */
      if (hasOwn && !own) continue;
      var url = own || txt(p.default_url).trim();
      if (!url) continue;
      /* رابط عام (default_url) مايظهرش على صفحة بتقول «مش متاح على منصات الاشتراك».
         بدل الزرار بنحط سطر صغير لو البرنامج له na_note. */
      if (!own && !watch) {
        if (p.na_note && naEl && !naDone) {
          var nn = document.createElement('p');
          nn.className = 'jwlink aff-na-note';
          nn.setAttribute('data-aff-na', key);
          nn.textContent = txt(p.na_note);
          naEl.insertAdjacentElement('afterend', nn);
          naDone = true;
        }
        continue;
      }
      if (p.subid === true && url.indexOf('subid=') === -1) {
        url += (url.indexOf('?') === -1 ? '?' : '&') + 'subid=' + encodeURIComponent(slug);
      }
      plan.push({ key: key, p: p, url: url });
    }
    if (!plan.length) return;

    if (!watch) {
      var head = null;
      var heads = document.querySelectorAll('h3.sub');
      for (var h = 0; h < heads.length; h++) {
        if (heads[h].textContent.indexOf('شوفه') !== -1) { head = heads[h]; break; }
      }
      if (!head) return;
      watch = document.createElement('div');
      watch.className = 'watch';
      var na = head.nextElementSibling;
      if (na && na.classList.contains('na')) na.insertAdjacentElement('afterend', watch);
      else head.insertAdjacentElement('afterend', watch);
      created = true;
    }

    var existingShahid = watch.querySelector('a[href*="shahid.mbc.net"]');
    var existingPrime = watch.querySelector('a[href*="amazon."], a[href*="primevideo."]');

    for (var j = 0; j < plan.length; j++) {
      var it = plan[j];
      var node = null;
      if (it.key === 'shahid' && existingShahid) node = upgrade(existingShahid, it.key, it.url);
      else if (it.key === 'prime' && existingPrime) node = upgrade(existingPrime, it.key, it.url);
      if (!node) {
        node = chip(it.key, it.p, it.url);
        if (it.key === 'shahid') watch.insertBefore(node, watch.firstChild);
        else watch.appendChild(node);
      }
      node.addEventListener('click', function (e) {
        var k = e.currentTarget.getAttribute('data-aff');
        if (typeof window.gtag === 'function') {
          window.gtag('event', 'affiliate_click', { program: k, work: slug });
        }
      });
    }

    /* الإفصاح الثابت بقى في فوتر الموقع. السطر ده اختياري تحت الأزرار
       وبيشتغل بس لو disclosure_in_page = true في ملف اللينكات. */
    var note = txt(cfg.disclosure).trim();
    if (note && cfg.disclosure_in_page === true) {
      var p2 = document.createElement('p');
      p2.className = 'jwlink aff-note';
      p2.setAttribute('data-aff-note', '1');
      p2.textContent = note;
      watch.insertAdjacentElement('afterend', p2);
    }

    if (created && watch.parentNode) { /* keep DOM tidy */ }
  }

  try {
    fetch(base + 'data/affiliate-links.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) { if (cfg) apply(cfg); })
      .catch(function () { /* مفيش ملف = مفيش أزرار */ });
  } catch (e) { /* متصفح قديم */ }
})();
