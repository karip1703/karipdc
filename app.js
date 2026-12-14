// İndirme bağlantıları, sürüm ve yenilikler GitHub'daki sürümlerden gelir (sayfa her sürümde yeniden yayınlanmaz).
// JavaScript çalışmazsa ya da GitHub'a ulaşılamazsa düğmeler en son sürüm sayfasına gider.
;(function () {
  var REPO = 'karip1703/karipdc-surumler'
  var API = 'https://api.github.com/repos/' + REPO + '/releases?per_page=8'
  var CACHE = 'karipdc-releases'

  function mb(bytes) {
    return Math.round(bytes / 1048576) + ' MB'
  }
  function dateTr(s) {
    return new Date(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag)
    if (cls) e.className = cls
    if (text != null) e.textContent = text
    return e
  }

  function load() {
    try {
      var c = JSON.parse(sessionStorage.getItem(CACHE) || 'null')
      if (c && Date.now() - c.at < 10 * 60 * 1000) return Promise.resolve(c.data)
    } catch (e) {}
    return fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        return r.json()
      })
      .then(function (data) {
        try {
          sessionStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), data: data }))
        } catch (e) {}
        return data
      })
  }

  function fillDownloads(rel) {
    var version = rel.tag_name.replace(/^v/, '')
    var find = function (re) {
      return rel.assets.filter(function (a) { return re.test(a.name) })[0]
    }
    var assets = { setup: find(/Setup-.*\.exe$/i), portable: find(/Portable\.zip$/i) }
    Object.keys(assets).forEach(function (k) {
      var a = assets[k]
      if (!a) return
      document.querySelectorAll('[data-dl="' + k + '"]').forEach(function (link) {
        link.href = a.browser_download_url
      })
      document.querySelectorAll('[data-dl-size="' + k + '"]').forEach(function (s) {
        s.textContent = '(' + mb(a.size) + ')'
      })
      document.querySelectorAll('[data-dl-meta="' + k + '"]').forEach(function (s) {
        s.textContent = 'Sürüm ' + version + ' · ' + mb(a.size) + ' · Windows 10 / 11'
      })
    })
    document.querySelectorAll('[data-latest-label]').forEach(function (s) {
      s.textContent = 'Sürüm ' + version + ' yayında · ' + dateTr(rel.published_at)
    })
  }

  // Sürüm notu: "- madde" ve iki boşlukla girintili "  - alt madde" satırları
  function release(rel, latest) {
    var item = el('article', 'rel' + (latest ? ' latest' : ''))
    var head = el('div', 'rel-head')
    head.appendChild(el('span', 'rel-ver', rel.tag_name.replace(/^v/, '')))
    if (latest) head.appendChild(el('span', 'pill ok', 'Güncel'))
    head.appendChild(el('span', 'rel-date', dateTr(rel.published_at)))
    item.appendChild(head)
    var ul = el('ul')
    var last = null
    ;(rel.body || '').split(/\r?\n/).forEach(function (l) {
      var m = /^(\s*)[-*]\s+(.*)$/.exec(l)
      if (!m) {
        // Madde olmayan ilk satırlar (ör. "İlk sürüm.") de gösterilir; kurulum notları gösterilmez
        if (!ul.children.length && l.trim() && !/\*\*|`/.test(l)) item.appendChild(el('p', 'muted', l.trim()))
        return
      }
      var text = m[2].replace(/\*\*/g, '')
      if (m[1].length >= 2 && last) {
        var sub = last.querySelector('ul') || last.appendChild(el('ul'))
        sub.appendChild(el('li', null, text))
        return
      }
      var li = el('li')
      var tag = /^(Yeni|Düzeltme):\s*/.exec(text)
      if (tag) {
        li.appendChild(el('b', tag[1] === 'Düzeltme' ? 'fix' : 'new', tag[1]))
        text = text.slice(tag[0].length)
        li.appendChild(document.createTextNode(' ' + text))
      } else li.textContent = text
      ul.appendChild(li)
      last = li
    })
    item.appendChild(ul)
    return item
  }

  // Son sürüm açık, öncekiler katlanmış
  function fillChangelog(list) {
    var box = document.getElementById('changelog')
    box.textContent = ''
    if (!list.length) {
      box.appendChild(el('p', 'muted', 'Henüz yayınlanmış sürüm yok.'))
      return
    }
    box.appendChild(release(list[0], true))
    var older = list.slice(1, 8)
    if (older.length) {
      var more = el('details', 'older')
      more.appendChild(el('summary', null, 'Önceki sürümler (' + older.length + ')'))
      older.forEach(function (rel) { more.appendChild(release(rel, false)) })
      box.appendChild(more)
    }
  }

  load()
    .then(function (list) {
      list = list.filter(function (r) { return !r.draft && !r.prerelease })
      if (list[0]) fillDownloads(list[0])
      fillChangelog(list)
    })
    .catch(function () {
      /* düğmeler zaten en son sürüm sayfasına gidiyor */
    })
})()
