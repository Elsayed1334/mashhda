/* مفضلة مشهد — محفوظة على الجهاز (localStorage)، بدون حسابات */
(function () {
  var KEY = 'mashhad-favs';
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function write(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 400))); } catch (e) {} }
  function has(s) { var a = read(); for (var i = 0; i < a.length; i++) if (a[i].s === s) return true; return false; }
  function toggle(item) {
    var a = read(), i = -1;
    for (var k = 0; k < a.length; k++) if (a[k].s === item.s) { i = k; break; }
    if (i > -1) a.splice(i, 1); else a.unshift(item);
    write(a); return i === -1;
  }
  function makeBtn(item, cls) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'fav-btn ' + (cls || '');
    var on = has(item.s);
    b.innerHTML = on ? '♥' : '♡';
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? 'إزالة من المفضلة' : 'أضف إلى المفضلة');
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var now = toggle(item);
      b.innerHTML = now ? '♥' : '♡';
      b.classList.toggle('on', now);
      b.setAttribute('aria-pressed', now ? 'true' : 'false');
      b.setAttribute('aria-label', now ? 'إزالة من المفضلة' : 'أضف إلى المفضلة');
    });
    return b;
  }
  window.MashhadFav = { read: read, has: has, toggle: toggle, makeBtn: makeBtn, KEY: KEY };

  function init() {
    var m = location.pathname.match(/\/work\/([^\/]+)\.html$/);
    if (m) {
      var h1 = document.querySelector('h1');
      if (h1 && !document.querySelector('.fav-wrap')) {
        var img = document.querySelector('.p-img');
        var en = document.querySelector('.work-en, .w-en, .en-title');
        var yr = document.querySelector('.w-year, .year, .chip-y');
        var item = { s: m[1], a: h1.textContent.trim(), e: en ? en.textContent.trim() : '', y: yr ? yr.textContent.trim() : '', img: img ? img.getAttribute('src') : '' };
        var wrap = document.createElement('div');
        wrap.className = 'fav-wrap';
        wrap.appendChild(makeBtn(item, 'fav-lg'));
        var lab = document.createElement('span');
        lab.className = 'fav-lab';
        lab.textContent = 'أضف للمفضلة';
        wrap.appendChild(lab);
        h1.parentNode.insertBefore(wrap, h1.nextSibling);
      }
    }
    var grid = document.getElementById('cat-grid');
    if (grid) {
      var add = function () {
        var cards = grid.querySelectorAll('a.card:not([data-fav])');
        for (var i = 0; i < cards.length; i++) {
          var c = cards[i]; c.setAttribute('data-fav', '1');
          var mm = (c.getAttribute('href') || '').match(/work\/([^\/]+)\.html/);
          if (!mm) continue;
          var im = c.querySelector('img');
          var label = (c.getAttribute('aria-label') || '').replace(/\s*\(.*$/, '').trim();
          var item = { s: mm[1], a: label, e: '', y: '', img: im ? im.getAttribute('src') : '' };
          var host = c.querySelector('div[style*="relative"]') || c;
          host.appendChild(makeBtn(item, 'fav-card'));
        }
      };
      add();
      try { new MutationObserver(add).observe(grid, { childList: true, subtree: true }); } catch (e) {}
    }
    var list = document.getElementById('fav-list');
    if (list) renderList(list);
  }

  function renderList(box) {
    var a = read();
    if (!a.length) {
      box.innerHTML = '<div class="fav-empty"><div class="fav-empty-i">♡</div><h2>لسه مضفتش حاجة</h2>' +
        '<p>اضغط القلب على أي فيلم أو مسلسل وهتلاقيه هنا. المفضلة محفوظة على جهازك بس، من غير تسجيل.</p>' +
        '<a class="head-cta" href="browse.html">اتفرّج على الأفلام</a></div>';
      return;
    }
    var html = '<div class="fav-count">' + a.length + ' في المفضلة</div><div class="fav-grid">';
    for (var i = 0; i < a.length; i++) {
      var x = a[i];
      html += '<div class="fav-item">' +
        '<a class="card" href="work/' + x.s + '.html" aria-label="' + String(x.a).replace(/"/g, '&quot;') + '">' +
        '<div class="poster"><img class="p-img" src="' + (x.img || '') + '" alt="" loading="lazy"></div>' +
        '<div class="fav-t">' + x.a + (x.y ? ' <span class="fav-y">' + x.y + '</span>' : '') + '</div></a>' +
        '<button type="button" class="fav-btn fav-card on" data-rm="' + x.s + '" aria-label="إزالة من المفضلة">♥</button>' +
        '</div>';
    }
    html += '</div>';
    box.innerHTML = html;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rm]');
      if (!b) return;
      e.preventDefault();
      var s = b.getAttribute('data-rm');
      var arr = read().filter(function (y) { return y.s !== s; });
      write(arr); renderList(box);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
