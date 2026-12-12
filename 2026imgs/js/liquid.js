/* LIQUID 交互：轮播 / 主题 / 搜索 / 目录 / 代码 / 灯箱 / 入场 / 预取 */
(function () {
  'use strict'

  var doc = document
  var root = doc.documentElement
  var $ = function (s, c) { return (c || doc).querySelector(s) }
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)) }
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  /* 页面级初始化：PJAX 换来新内容后要再跑一遍。
     全局绑定（页头、搜索、右键菜单、配色、光标……）只绑一次，不进这里。 */
  var pageInits = []
  function pageInit (fn) { pageInits.push(fn) }
  function runPageInits () {
    for (var i = 0; i < pageInits.length; i++) {
      try { pageInits[i]() } catch (e) {}
    }
  }
  // 统一站内跳转入口：PJAX 就绪后会被替换成无刷新跳转
  var goTo = function (u) { location.href = u }

  /* ---------------- 操作提示长条（夜间切换 / 复制成功） ---------------- */
  var toastEl = $('#liToast')
  var toastTimer = 0
  function showToast (text) {
    if (!toastEl) return
    toastEl.innerHTML = text
    toastEl.classList.add('is-show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-show') }, 2200)
  }
  // 从一组文案里随机挑一句，让提示更有趣
  function toastFrom (arr) { showToast(arr[Math.floor(Math.random() * arr.length)]) }
  // 稳健复制：clipboard API 被拒（本地 HTTP / 无权限）时回退 execCommand，失败也照常回调
  function copyText (text, cb) {
    var ok = function () { cb(true) }
    var fallback = function () {
      var ta = doc.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.cssText = 'position:fixed;top:-9999px;opacity:0'
      doc.body.appendChild(ta)
      ta.select(); ta.setSelectionRange(0, ta.value.length)
      var done = false
      try { done = doc.execCommand('copy') } catch (e) {}
      doc.body.removeChild(ta)
      cb(done)
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, fallback)
    } else fallback()
  }

  /* ---------------- 主题 ---------------- */
  var KEY = 'liquid-theme'
  function setTheme (mode) {
    root.dataset.theme = mode
    try { localStorage.setItem(KEY, mode) } catch (e) {}
    var btn = $('#themeBtn')
    if (btn) {
      btn.setAttribute('aria-label', mode === 'dark' ? '切换到浅色模式' : '切换到深色模式')
      btn.innerHTML = mode === 'dark'
        ? '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
        : '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.3 8.3 0 0 1 9.5 4 8.4 8.4 0 1 0 20 14.5Z"/></svg>'
    }
    var railTheme = $('#railTheme')
    if (railTheme && btn) railTheme.innerHTML = btn.innerHTML
  }
  setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light')
  var themeBtn = $('#themeBtn')
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark'
      setTheme(next)
      toastFrom(next === 'dark'
        ? ['把灯关啦，进入夜航模式 <b>◐</b>', '夜色上线，眼睛说谢谢 <b>◑</b>', '切换夜航，灵感继续营业 <b>✦</b>']
        : ['天亮了，把世界调回原色 <b>◑</b>', '日光进场，精神也跟着满格 <b>✦</b>', '灯打开啦，欢迎回来 <b>◐</b>'])
    })
  }

  /* ---------------- 页头 / 菜单 ---------------- */
  var header = $('#siteHeader')
  var toTop = $('#toTop')
  var scrollTick = false
  // 缓存文档高度：每帧读 scrollHeight 会强制同步布局，滚动时白白掉帧
  var docH = 0
  function measureDoc () { docH = doc.documentElement.scrollHeight - window.innerHeight }
  measureDoc()
  window.addEventListener('resize', measureDoc, { passive: true })
  window.addEventListener('load', measureDoc)
  var lastY = -1
  var lastPct = -1
  // 记住每个页面滚到哪了：PJAX 后退时用来还原位置
  var scrollMem = {}
  var progressBar = $('#readProgress')
  var railPct = $('#railPercent')
  function onScroll () {
    var y = window.scrollY || 0
    if (y === lastY) return
    lastY = y
    scrollMem[location.pathname + location.search] = y
    if (header) header.classList.toggle('is-scrolled', y > 12)
    if (docH < 0) docH = 0
    var p = docH > 0 ? Math.min(100, (y / docH) * 100) : 0
    if (progressBar) progressBar.style.width = p + '%'
    var pct = Math.round(p)
    if (pct !== lastPct) {
      lastPct = pct
      if (railPct) railPct.textContent = pct + '%'
    }
    if (toTop) toTop.classList.toggle('is-show', y > 420)
  }
  window.addEventListener('scroll', function () {
    if (scrollTick) return
    scrollTick = true
    requestAnimationFrame(function () { onScroll(); scrollTick = false })
  }, { passive: true })
  onScroll()
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }) })

  var menuBtn = $('#menuBtn')
  var nav = $('#drawerNav')
  var scrim = $('#navScrim')
  var drawerClose = $('#drawerClose')
  function setNav (open) {
    if (!nav) return
    nav.classList.toggle('is-open', open)
    if (scrim) scrim.classList.toggle('is-open', open)
    doc.body.classList.toggle('nav-open', open)
    if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false')
    if (open) rollStats()
  }

  /* 抽屉数据卡：展开时数字从 0 模糊滚动到目标值 */
  var dstatNums = $$('.drawer .dstat strong')
  var rollTimers = []
  var rollToken = 0
  function rollStats () {
    if (!dstatNums.length || reduced) return
    rollToken++
    var my = rollToken
    rollTimers.forEach(clearTimeout)
    rollTimers = []
    dstatNums.forEach(function (el, i) {
      var to = parseInt(el.dataset.to || el.textContent, 10)
      if (isNaN(to)) return
      el.dataset.to = to
      el.textContent = '0'
      rollTimers.push(setTimeout(function () {
        var start = performance.now()
        var dur = 700 + i * 110
        ;(function tick (now) {
          if (my !== rollToken) return
          var p = Math.min(1, (now - start) / dur)
          var e = 1 - Math.pow(1 - p, 3)
          if (p < 1) {
            el.textContent = Math.round(to * e)
            el.style.filter = 'blur(' + ((1 - e) * 2.6).toFixed(2) + 'px)'
            el.style.transform = 'translateY(' + ((1 - e) * 5).toFixed(1) + 'px)'
            requestAnimationFrame(tick)
          } else {
            el.textContent = to
            el.style.filter = ''
            el.style.transform = ''
          }
        })(start)
      }, i * 80))
    })
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setNav(!nav.classList.contains('is-open')) })
  if (scrim) scrim.addEventListener('click', function () { setNav(false) })
  if (drawerClose) drawerClose.addEventListener('click', function () { setNav(false) })
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { setNav(false); setTocPop(false) }
  })
  if (nav) {
    $$('a.nav-link, .nav-sub a', nav).forEach(function (a) {
      a.addEventListener('click', function () { setNav(false) })
    })
  }
  $$('.sub-toggle').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation()
      var item = btn.closest('.nav-item')
      var open = item.classList.toggle('is-open')
      btn.setAttribute('aria-expanded', open ? 'true' : 'false')
    })
  })

  /* ---------------- 轮播 ---------------- */
  var carStopPrev = null
  pageInit(function () {
  if (carStopPrev) { carStopPrev(); carStopPrev = null }
  var car = $('#carousel')
  if (car) {
    var slides = $$('.car-slide', car)
    var dots = $$('.car-dot', car)
    var cur = 0
    var timer = null
    // 尊重主题配置里设置的间隔（最小 500ms），不再强制抬到 3000ms
    var interval = Math.max(500, parseInt(car.dataset.interval, 10) || 5600)
    var autoplay = car.dataset.autoplay !== '0' && !reduced

    function go (n) {
      if (!slides.length) return
      cur = (n + slides.length) % slides.length
      var current = $('#carCurrent', car)
      if (current) current.textContent = ('0' + (cur + 1)).slice(-2)
      slides.forEach(function (s, i) {
        var on = i === cur
        s.classList.toggle('is-active', on)
        s.setAttribute('aria-hidden', on ? 'false' : 'true')
        s.tabIndex = on ? 0 : -1
      })
      dots.forEach(function (d, i) {
        d.classList.toggle('is-active', i === cur)
        d.setAttribute('aria-selected', i === cur ? 'true' : 'false')
      })
    }
    function play () {
      if (!autoplay || slides.length < 2) return
      stop()
      timer = setInterval(function () { go(cur + 1) }, interval)
    }
    function stop () { if (timer) { clearInterval(timer); timer = null } }
    // 滚动时暂停自动播放：500ms 间隔的轮播在滑动时会连续解码/重绘，明显掉帧
    window.__liCarScroll = function (paused) {
      if (paused) stop()
      else if (!car.matches(':hover') && !doc.hidden) play()
    }

    var prev = $('.car-arrow.prev', car)
    var next = $('.car-arrow.next', car)
    var playBtn = $('.car-play', car)
    if (prev) prev.addEventListener('click', function () { go(cur - 1); play() })
    if (next) next.addEventListener('click', function () { go(cur + 1); play() })
    dots.forEach(function (d) {
      var idx = parseInt(d.dataset.index, 10) || 0
      d.addEventListener('click', function () { go(idx); play() })
      // 鼠标悬停指示点即跳到对应一张
      d.addEventListener('mouseenter', function () { if (idx !== cur) { go(idx); play() } })
    })
    if (playBtn) {
      playBtn.addEventListener('click', function () {
        autoplay = !autoplay
        playBtn.setAttribute('aria-label', autoplay ? '暂停轮播' : '播放轮播')
        playBtn.innerHTML = autoplay
          ? '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M9 5v14M15 5v14"/></svg>'
          : '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m8 5 11 7-11 7Z"/></svg>'
        if (autoplay) play(); else stop()
      })
    }
    car.addEventListener('mouseenter', stop)
    car.addEventListener('mouseleave', play)
    doc.addEventListener('visibilitychange', function () { doc.hidden ? stop() : play() })

    var tx = 0, ty = 0
    car.addEventListener('touchstart', function (e) {
      tx = e.touches[0].clientX; ty = e.touches[0].clientY; stop()
    }, { passive: true })
    car.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - tx
      var dy = e.changedTouches[0].clientY - ty
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1))
      play()
    }, { passive: true })
    // 鼠标悬停轮播时用滚轮切换（向下 next / 向上 prev），节流避免一次滚太快
    var wheelLock = 0
    car.addEventListener('wheel', function (e) {
      if (!slides.length) return
      e.preventDefault()
      var now = Date.now()
      if (now - wheelLock < 420) return
      wheelLock = now
      go(cur + (e.deltaY > 0 ? 1 : -1))
      play()
    }, { passive: false })
    play()
    carStopPrev = stop
  }
  })

  /* ---------------- 图片：骨架屏等待 → 淡入（失败才降级） ---------------- */
  function watchImg (img) {
    var box = img.closest('.feed-thumb, .ph-media, .car-media, .rc-thumb, .cgc-media, .dpost-thumb, .flink-item-icon, .post-cover')
    var done = function () {
      img.classList.add('is-loaded')
      if (box) box.classList.add('is-ready')
    }
    var fail = function () {
      img.classList.add('is-broken')
      if (box) box.classList.add('is-ready')
      if (box && box.classList.contains('feed-thumb')) {
        var item = box.closest('.feed-item')
        var title = item && $('.feed-title', item)
        var mark = doc.createElement('span')
        mark.className = 'ft-mark'
        mark.textContent = title ? title.textContent.trim().charAt(0) : '文'
        box.classList.add('is-fallback')
        box.innerHTML = ''
        box.appendChild(mark)
      }
    }
    if (img.complete) {
      if (img.naturalWidth > 0) done()
      else fail()
      return
    }
    img.addEventListener('load', done, { once: true })
    img.addEventListener('error', fail, { once: true })
  }
  pageInit(function () {
    $$('main img, .drawer img, .side-stack img').forEach(function (img) {
      if (img.closest('#lightbox')) return
      watchImg(img)
    })
  })

  /* ---------------- 文章列表：桌面卡片光斑跟随 ---------------- */
  pageInit(function () {
  var feedList = $('.feed-list')
  if (feedList && window.matchMedia('(min-width: 860px)').matches) {
    var spotTick = false
    var spotEvt = null
    feedList.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return
      spotEvt = e
      if (spotTick) return
      spotTick = true
      requestAnimationFrame(function () {
        spotTick = false
        var card = spotEvt.target.closest ? spotEvt.target.closest('.feed-item') : null
        if (!card) return
        var r = card.getBoundingClientRect()
        card.style.setProperty('--mx', (spotEvt.clientX - r.left).toFixed(0) + 'px')
        card.style.setProperty('--my', (spotEvt.clientY - r.top).toFixed(0) + 'px')
      })
    }, { passive: true })
    feedList.addEventListener('pointerleave', function () {
      $$('.feed-item', feedList).forEach(function (c) {
        c.style.removeProperty('--mx')
        c.style.removeProperty('--my')
      })
    })
  }
  })

  /* ---------------- 入场动画 ---------------- */
  // 元素默认就是可见的，动画只是进场时轻轻抬一下；即便快速滑过、观察者还没
  // 回调，下面也不会出现空白在等动画。只动 opacity / transform，不触发布局。
  pageInit(function () {
  var reveals = $$('[data-reveal]')
  if (reveals.length && 'IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return
        var el = en.target
        if (el.classList.contains('reveal-in')) { io.unobserve(el); return }
        var sibs = el.parentElement ? $$('[data-reveal]', el.parentElement) : []
        var i = Math.max(0, sibs.indexOf(el))
        el.style.animationDelay = Math.min(i, 3) * 45 + 'ms'
        el.classList.add('reveal-in')
        io.unobserve(el)
      })
    }, { rootMargin: '0px 0px 360px 0px', threshold: .01 })
    reveals.forEach(function (el) { io.observe(el) })
  } else {
    reveals.forEach(function (el) { el.classList.add('reveal-in') })
  }
  })

  /* ---------------- 搜索 ---------------- */
  var dialog = $('#searchDialog')
  var input = $('#searchInput')
  var sBody = $('#searchBody')
  var sCount = $('#searchCount')
  var index = null
  var loading = false
  var active = -1

  function plain (html) {
    var d = doc.createElement('div')
    d.innerHTML = html
    return (d.textContent || '').replace(/\s+/g, ' ').trim()
  }
  function esc (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    })
  }
  function hi (text, q) {
    var i = String(text).toLowerCase().indexOf(q.toLowerCase())
    if (i < 0) return esc(text)
    return esc(text.slice(0, i)) + '<b>' + esc(text.slice(i, i + q.length)) + '</b>' + esc(text.slice(i + q.length))
  }
  function fromXML (xml) {
    var data = new DOMParser().parseFromString(xml, 'text/xml')
    return Array.prototype.map.call(data.getElementsByTagName('entry'), function (n) {
      var t = n.getElementsByTagName('title')[0]
      var u = n.getElementsByTagName('url')[0]
      var c = n.getElementsByTagName('content')[0]
      return { title: t ? t.textContent : '', url: u ? u.textContent : '', text: c ? plain(c.textContent) : '' }
    })
  }
  function loadIndex () {
    if (index || loading) return Promise.resolve(index || [])
    loading = true
    return fetch('/search-index.json', { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('no index'); return r.json() })
      .then(function (list) {
        return list.map(function (it) {
          return { title: it.t || '', url: it.u || '', date: it.d || '', group: it.g || '', text: it.x || '' }
        })
      })
      .catch(function () {
        return fetch('/search.xml', { credentials: 'same-origin' })
          .then(function (r) { return r.text() })
          .then(fromXML)
      })
      .then(function (list) {
        index = list || []
        loading = false
        if (sCount) sCount.textContent = index.length + ' 篇'
        return index
      })
      .catch(function () { loading = false; index = []; return index })
  }
  function renderSearch (q) {
    if (!sBody) return
    q = q.trim()
    active = -1
    if (!q) {
      sBody.innerHTML = '<p class="search-tip">输入关键词开始搜索，支持标题、正文与标签。</p>'
      return
    }
    var ql = q.toLowerCase()
    var hits = []
    ;(index || []).forEach(function (item) {
      var t = (item.title || '').toLowerCase()
      var c = (item.text || '').toLowerCase()
      var score = 0
      if (t.indexOf(ql) === 0) score += 30
      else if (t.indexOf(ql) > -1) score += 18
      if (item.group && item.group.toLowerCase().indexOf(ql) > -1) score += 10
      var pos = c.indexOf(ql)
      if (pos > -1) score += 6
      if (score <= 0) return
      var start = Math.max(0, pos - 34)
      var snippet = pos > -1 ? (start > 0 ? '…' : '') + item.text.slice(start, pos + q.length + 60) + '…' : ''
      hits.push({ item: item, score: score, snippet: snippet })
    })
    hits.sort(function (a, b) { return b.score - a.score })
    if (!hits.length) {
      sBody.innerHTML = '<p class="search-empty">没有找到与「' + esc(q) + '」相关的内容</p>'
      return
    }
    sBody.innerHTML = hits.slice(0, 14).map(function (h, i) {
      return '<a class="search-item' + (i === 0 ? ' is-active' : '') + '" href="' + h.item.url + '">' +
        '<div class="t">' + hi(h.item.title, q) + '</div>' +
        (h.snippet ? '<div class="d">' + hi(h.snippet, q) + '</div>' : '') + '</a>'
    }).join('')
    active = 0
  }
  function move (dir) {
    var items = $$('.search-item', sBody)
    if (!items.length) return
    if (items[active]) items[active].classList.remove('is-active')
    active = (active + dir + items.length) % items.length
    items[active].classList.add('is-active')
    items[active].scrollIntoView({ block: 'nearest' })
  }
  function openSearch () {
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    loadIndex().then(function () { if (input && input.value) renderSearch(input.value) })
    setTimeout(function () { if (input) input.focus() }, 30)
  }
  $$('[data-open-search], #searchBtn').forEach(function (el) { el.addEventListener('click', openSearch) })
  if ($('#searchClose')) $('#searchClose').addEventListener('click', function () { dialog.close() })
  if (dialog) {
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close() })
  }
  if (input) {
    input.addEventListener('input', function () { renderSearch(input.value) })
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1) }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
      else if (e.key === 'Enter') {
        var a = $('.search-item.is-active', sBody)
        if (a) { e.preventDefault(); goTo(a.href) }
      }
    })
  }
  doc.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/INPUT|TEXTAREA/.test(doc.activeElement.tagName) && !(dialog && dialog.open)) { e.preventDefault(); openSearch() }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch() }
  })

  /* ---------------- 目录 ---------------- */
  var heads = [] // 供右侧工具栏判断是否显示目录；PJAX 换页后会被重算
  pageInit(function () {
  var main = $('#postBody')
  heads = main ? $$('h2, h3', main) : []
  // 过滤正文里误粘贴的 front-matter 残留标题（如 abbrlink: '0'）
  heads = heads.filter(function (h) { return !/^abbrlink\s*[:：]/i.test(h.textContent.trim()) })
  var tocBoxes = [$('#tocList'), $('#tocListM'), $('#tocPopList')].filter(Boolean)
  // PJAX 换页时浮层在 #main 之外不会被替换，先清空，否则旧条例会一直叠加
  tocBoxes.forEach(function (b) { b.innerHTML = '' })
  if (heads.length && tocBoxes.length) {
    heads.forEach(function (h, i) {
      if (!h.id) h.id = 'section-' + i
      tocBoxes.forEach(function (box) {
        var a = doc.createElement('a')
        a.className = 'toc-link' + (h.tagName === 'H3' ? ' d3' : '')
        a.href = '#' + h.id
        a.textContent = h.textContent.replace('#', '').trim()
        a.dataset.target = h.id
        box.appendChild(a)
      })
    })
    var links = $$('.toc-link', tocBoxes[0])
    if ('IntersectionObserver' in window) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return
          tocBoxes.forEach(function (box) {
            $$('.toc-link', box).forEach(function (a) { a.classList.toggle('is-active', a.dataset.target === en.target.id) })
          })
        })
      }, { rootMargin: '-12% 0px -76% 0px' })
      heads.forEach(function (h) { spy.observe(h) })
    }
  } else {
    var aside = $('#tocAside')
    if (aside) aside.style.display = 'none'
    var layout = $('.post-layout')
    if (layout) layout.classList.add('no-toc')
  }
  // 目录 / 评论 / 阅读模式按钮常驻 DOM（PJAX 只换 #main，重渲染按钮不可靠），
  // 这里按当前页实际情况显示或隐藏
  var railTocEl = $('#railToc')
  if (railTocEl) railTocEl.classList.toggle('is-off', !heads.length)
  // 评论键有两枚：桌面在主工具条、手机收在设置面板里，一起按有没有评论区开关
  var hasComments = !!$('#comments')
  var railCmtEl = $('#railComment')
  if (railCmtEl) railCmtEl.classList.toggle('is-off', !hasComments)
  var railCmtMEl = $('#railCommentM')
  if (railCmtMEl) railCmtMEl.classList.toggle('is-off', !hasComments)
  var railReadEl = $('#railRead')
  if (railReadEl) railReadEl.classList.toggle('is-off', !main)
  var railAsideEl = $('#railAside')
  if (railAsideEl) railAsideEl.classList.toggle('is-off', !main)
  })

  /* ---------------- 右侧悬浮工具栏 ---------------- */
  var tocPop = $('#tocPop')
  var railToc = $('#railToc')
  var mobileMQ = window.matchMedia('(max-width: 559px)')
  function setTocPop (open) {
    if (!tocPop) return
    open = !!open
    tocPop.classList.toggle('is-open', open)
    tocPop.setAttribute('aria-hidden', open ? 'false' : 'true')
    if (railToc) railToc.classList.toggle('is-active', open)
    // 移动端目录展开时锁住背景滚动，避免背后文章跟着滑
    root.classList.toggle('toc-open', open && mobileMQ.matches)
  }
  if (mobileMQ.addEventListener) {
    mobileMQ.addEventListener('change', function (e) { if (!e.matches) root.classList.remove('toc-open') })
  }
  // 统一的锚点跳转：目录点击、评论区跳转共用同一套逻辑
  // 默认直接到位（带顶栏偏移），toc_smooth: true 时平滑滚动
  function jumpToId (id) {
    var target = id ? doc.getElementById(id) : null
    if (!target) return false
    var off = header ? header.offsetHeight + 12 : 12
    var smooth = root.dataset.tocSmooth === '1' && !reduced
    var jump = function () {
      var y = Math.max(0, target.getBoundingClientRect().top + (window.scrollY || 0) - off)
      if (smooth) {
        window.scrollTo({ top: y, behavior: 'smooth' })
      } else {
        // 站点默认 scroll-behavior: smooth，直接跳要临时改回 auto
        var prev = root.style.scrollBehavior
        root.style.scrollBehavior = 'auto'
        window.scrollTo({ top: y, behavior: 'auto' })
        root.style.scrollBehavior = prev
      }
    }
    jump()
    if (history.replaceState) history.replaceState(null, '', '#' + id)
    // 懒加载图片补齐高度后位置会漂移，做一次轻微校正（用户自己滑动则放弃）
    var moved = false
    var onMove = function () { moved = true }
    window.addEventListener('wheel', onMove, { passive: true, once: true })
    window.addEventListener('touchstart', onMove, { passive: true, once: true })
    setTimeout(function () {
      window.removeEventListener('wheel', onMove)
      window.removeEventListener('touchstart', onMove)
      if (moved) return
      var d = target.getBoundingClientRect().top - off
      if (Math.abs(d) > 8) jump()
    }, 520)
    return true
  }
  doc.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('.toc-link, a[href="#comments"]') : null
    if (!link) return
    var id = link.dataset.target || (link.getAttribute('href') || '').replace(/^#/, '')
    if (!id || !jumpToId(id)) return
    e.preventDefault()
    setTocPop(false)
  })
  if (railToc) railToc.addEventListener('click', function () { setTocPop(!tocPop.classList.contains('is-open')) })
  if (tocPop) {
    tocPop.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') setTocPop(false)
    })
    doc.addEventListener('click', function (e) {
      if (!tocPop.classList.contains('is-open')) return
      if (tocPop.contains(e.target) || (railToc && railToc.contains(e.target))) return
      setTocPop(false)
    })
  }
  var railSearch = $('#railSearch')
  if (railSearch) railSearch.addEventListener('click', openSearch)
  var railTheme = $('#railTheme')
  if (railTheme) railTheme.addEventListener('click', function () { if (themeBtn) themeBtn.click() })
  var railTop = $('#railTop')
  if (railTop) railTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }) })
  var railBottom = $('#railBottom')
  if (railBottom) railBottom.addEventListener('click', function () {
    window.scrollTo({ top: doc.documentElement.scrollHeight, behavior: reduced ? 'auto' : 'smooth' })
  })
  var tocClose = $('#tocClose')
  if (tocClose) tocClose.addEventListener('click', function () { setTocPop(false) })

  /* ---------------- Butterfly 式右侧设置 ---------------- */
  var rightside = $('#rightside')
  var configBtn = $('#rightsideConfig')
  if (configBtn) {
    // 设置按钮只由自己开合，点页面别处不自动收起
    configBtn.addEventListener('click', function (e) {
      e.stopPropagation()
      var open = rightside.classList.toggle('is-open')
      configBtn.setAttribute('aria-expanded', open ? 'true' : 'false')
    })
  }

  // 手机端评论键收在设置面板里：点它先把面板收起，再走统一的锚点跳转
  var railCmtM = $('#railCommentM')
  if (railCmtM) {
    railCmtM.addEventListener('click', function () {
      if (!rightside) return
      rightside.classList.remove('is-open')
      if (configBtn) configBtn.setAttribute('aria-expanded', 'false')
    })
  }

  var railRead = $('#railRead')
  if (railRead) {
    railRead.addEventListener('click', function () {
      var on = doc.body.classList.toggle('read-mode')
      railRead.classList.toggle('is-active', on)
      if (themeBtn) {
        var label = $('.post-main')
        if (label) label.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
      }
    })
  }
  var railAside = $('#railAside')
  if (railAside) {
    railAside.addEventListener('click', function () {
      var off = doc.body.classList.toggle('aside-hidden')
      railAside.classList.toggle('is-active', off)
    })
  }

  /* ---------------- 代码块 ---------------- */
  // 代码高亮完全交给 Hexo 构建期完成（highlight.js）。
  // 以前这里在客户端又跑一遍分词并重建 innerHTML：既触发了整篇文档重排
  // （配合下面读 scrollWidth 就是一次几百毫秒的长任务），也让首屏看到的
  // 样式和刷新后不一致。现在只做“加复制条 + 测量横向溢出”。
  pageInit(function () {
  var hlFigs = $$('.post-main figure.highlight')
  hlFigs.forEach(function (fig) {
    if ($('.code-bar', fig)) return
    var cls = Array.prototype.slice.call(fig.classList).filter(function (c) { return c && c !== 'highlight' })
    var lang = (cls[0] || 'code').toUpperCase()
    var bar = doc.createElement('div')
    bar.className = 'code-bar'
    bar.innerHTML = '<span>' + esc(lang) + '</span>' +
      '<button class="code-copy" type="button" aria-label="复制代码">' +
      '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>\u590d\u5236</button>'
    fig.appendChild(bar)
    var btn = $('.code-copy', bar)
    btn.addEventListener('click', function () {
      var code = $('.code pre', fig) || $('pre', fig)
      var text = code ? code.innerText : fig.innerText
      copyText(text, function () {
        btn.classList.add('is-done')
        btn.textContent = '\u5df2\u590d\u5236'
        toastFrom(['收好了，代码已经躺在剪贴板 <b>✦</b>', '复制完成，去贴吧少年 <b>◇</b>', '这段代码归你了 <b>◈</b>'])
        setTimeout(function () { btn.classList.remove('is-done'); btn.textContent = '\u590d\u5236' }, 1800)
      })
    })
  })

  // 横向溢出标记：先读完再写类名，避免“读-写-读”互相触发整篇重排
  function syncCodeOverflow () {
    var reads = []
    hlFigs.forEach(function (fig) {
      var pre = $('.code pre', fig)
      if (!pre) return
      reads.push([fig, pre.scrollWidth, pre.clientWidth, pre.scrollLeft])
    })
    reads.forEach(function (r) {
      var fig = r[0], can = r[1] > r[2] + 2
      fig.classList.toggle('is-scrollable', can)
      fig.classList.toggle('is-scrolled-end', !can || r[3] + r[2] >= r[1] - 6)
    })
  }
  if (hlFigs.length) {
    hlFigs.forEach(function (fig) {
      var pre = $('.code pre', fig)
      if (!pre) return
      var queued = false
      pre.addEventListener('scroll', function () {
        if (queued) return
        queued = true
        requestAnimationFrame(function () {
          queued = false
          var can = pre.scrollWidth > pre.clientWidth + 2
          fig.classList.toggle('is-scrollable', can)
          fig.classList.toggle('is-scrolled-end', !can || pre.scrollLeft + pre.clientWidth >= pre.scrollWidth - 6)
        })
      }, { passive: true })
    })
    // 一帧之后统一测一次（此时样式已就绪），不再同步阻塞首屏
    requestAnimationFrame(syncCodeOverflow)
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(syncCodeOverflow).catch(function () {})
    var codeRz = 0
    window.addEventListener('resize', function () {
      clearTimeout(codeRz)
      codeRz = setTimeout(syncCodeOverflow, 180)
    }, { passive: true })
  }

  /* ---------------- 代码块 / 表格 ---------------- */
  $$('.post-main figure.highlight').forEach(function (fig) {
    if ($('.code-bar', fig)) return
    // 代码区横向滚动：行号列固定，只有 .code pre 滑动
    var pre = $('.code pre', fig)
    if (pre) {
      var mark = function () {
        var can = pre.scrollWidth > pre.clientWidth + 2
        fig.classList.toggle('is-scrollable', can)
        fig.classList.toggle('is-scrolled-end', !can || pre.scrollLeft + pre.clientWidth >= pre.scrollWidth - 6)
      }
      pre.addEventListener('scroll', mark, { passive: true })
      mark()
      window.addEventListener('load', mark)
    }
    var cls = Array.prototype.slice.call(fig.classList).filter(function (c) { return c && c !== 'highlight' })
    var lang = (fig.dataset.lang || cls[0] || 'code').toUpperCase()
    var bar = doc.createElement('div')
    bar.className = 'code-bar'
    bar.innerHTML = '<span>' + esc(lang) + '</span>' +
      '<button class="code-copy" type="button" aria-label="复制代码">' +
      '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>复制</button>'
    fig.appendChild(bar)
    var btn = $('.code-copy', bar)
    btn.addEventListener('click', function () {
      var code = $('.code pre', fig) || $('pre', fig)
      var text = code ? code.innerText : fig.innerText
      copyText(text, function () {
        btn.classList.add('is-done')
        btn.textContent = '已复制'
        toastFrom(['收好了，代码已经躺在剪贴板 <b>✦</b>', '复制完成，去贴吧少年 <b>◇</b>', '这段代码归你了 <b>◈</b>'])
        setTimeout(function () { btn.classList.remove('is-done'); btn.textContent = '复制' }, 1800)
      })
    })
  })
  $$('.post-main table').forEach(function (table) {
    if (table.closest('figure.highlight') || table.closest('.table-wrap')) return
    var wrap = doc.createElement('div')
    wrap.className = 'table-wrap'
    table.parentNode.insertBefore(wrap, table)
    wrap.appendChild(table)
  })
  })

  /* ---------------- 本地 AI 摘要：提取式摘要 + 打字机（不请求接口） ---------------- */
  pageInit(function () {
  var aiBox = $('#aiSummary')
  var aiOut = $('#aiSummaryText')
  if (aiBox && aiOut && $('#postBody')) {
    var aiTimer = null
    var aiToken = 0
    var AI_STOP = ('我们 你们 他们 这个 那个 可以 如果 因为 所以 但是 然后 这样 那样 自己 没有 什么 时候 需要 通过 进行 以及 对于 使用 这些 那些 这种 那种 之后 之前 还是 已经 现在 其实 不是 就是 只是 那么 这里 那里 一个 一下 东西 事情 问题 感觉 可能 应该 大家 分享 文章 内容 部分').split(' ')

    function aiSentences (text) {
      return (text.match(/[^。！？!?；;\.\n]+[。！？!?；;\.]?/g) || [])
        .map(function (s) { return s.trim() })
        .filter(function (s) {
          if (s.length < 14 || s.length > 120) return false
          if (/^(目录|前言|参考|版权|本文|上一篇|下一篇|标签|分享|声明|abbrlink)/.test(s)) return false
          if (/^[\s\W]+$/.test(s)) return false
          return true
        })
    }
    function aiTokens (s) {
      var out = []
      ;(s.match(/[\u4e00-\u9fa5]+/g) || []).forEach(function (run) {
        for (var i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2))
      })
      ;(s.match(/[A-Za-z][A-Za-z0-9+#./-]{1,}/g) || []).forEach(function (w) { out.push(w.toLowerCase()) })
      return out
    }
    function aiBuild () {
      var clone = $('#postBody').cloneNode(true)
      $$('pre, code, figure, table, script, style, .toc, .headerlink, .hide-block, .note-title', clone).forEach(function (n) {
        if (n.parentNode) n.parentNode.removeChild(n)
      })
      var raw = (clone.textContent || '').replace(/\s+/g, ' ').trim()
      var list = aiSentences(raw)
      if (!list.length) return ''
      var freq = {}
      list.forEach(function (s) {
        aiTokens(s).forEach(function (t) {
          if (AI_STOP.indexOf(t) > -1) return
          freq[t] = (freq[t] || 0) + 1
        })
      })
      var scored = list.map(function (s, i) {
        var toks = aiTokens(s)
        var sum = 0
        toks.forEach(function (t) {
          if (AI_STOP.indexOf(t) > -1) return
          if (freq[t] > 1) sum += Math.log(1 + freq[t])
        })
        var pos = 1 + Math.max(0, .3 - i * .012)
        return { s: s, i: i, score: (sum / Math.sqrt(Math.max(6, s.length))) * pos }
      })
      scored.sort(function (a, b) { return b.score - a.score })
      var picked = []
      var total = 0
      for (var i = 0; i < scored.length && picked.length < 3; i++) {
        if (total + scored[i].s.length > 200 && picked.length) continue
        picked.push(scored[i])
        total += scored[i].s.length
        if (total >= 150) break
      }
      picked.sort(function (a, b) { return a.i - b.i })
      return picked.map(function (p) { return p.s }).join('')
    }

    var aiText = aiBuild()
    function aiType () {
      aiToken++
      var my = aiToken
      if (aiTimer) { clearTimeout(aiTimer); aiTimer = null }
      aiBox.classList.remove('is-done', 'is-typing')
      aiOut.textContent = ''
      if (!aiText) {
        aiOut.textContent = '这篇偏短，直接往下读就好。'
        aiBox.classList.add('is-done')
        return
      }
      if (reduced) {
        aiOut.textContent = aiText
        aiBox.classList.add('is-done')
        return
      }
      aiBox.classList.add('is-typing')
      var chars = aiText.split('')
      var i = 0
      ;(function tick () {
        if (my !== aiToken) return
        var ch = chars[i]
        i++
        aiOut.textContent = chars.slice(0, i).join('')
        if (i >= chars.length) {
          aiBox.classList.remove('is-typing')
          aiBox.classList.add('is-done')
          return
        }
        var d = /[。！？!?]/.test(ch) ? 120 : (/[，、；;：:]/.test(ch) ? 58 : 16)
        aiTimer = setTimeout(tick, d)
      })()
    }

    var aiStarted = false
    var aiStart = function () { if (aiStarted) return; aiStarted = true; aiType() }
    if ('IntersectionObserver' in window) {
      var aiIO = new IntersectionObserver(function (es) {
        if (es.some(function (x) { return x.isIntersecting })) { aiStart(); aiIO.disconnect() }
      }, { rootMargin: '180px' })
      aiIO.observe(aiBox)
    } else aiStart()
    var aiBtn = $('#aiSummaryRetry')
    if (aiBtn) aiBtn.addEventListener('click', function () { aiStarted = true; aiType() })
  }
  })

  /* ---------------- tabs / hide ---------------- */
  doc.addEventListener('click', function (e) {
    var tab = e.target.closest('.tabs [data-tab], .tabs .tab-nav button')
    if (tab) {
      var box = tab.closest('.tabs')
      $$('[data-tab], .tab-nav button', box).forEach(function (t) { t.classList.remove('active') })
      tab.classList.add('active')
      var name = tab.dataset.tab || tab.textContent.trim()
      $$('.tab-item', box).forEach(function (it) {
        it.style.display = (it.dataset.tab === name || it.textContent.trim() === name) ? '' : 'none'
      })
      return
    }
    var hide = e.target.closest('.hide-button, .hide-inline')
    if (hide) {
      var target = hide.closest('.hide-block, .hide-inline')
      if (target) target.classList.toggle('is-open')
    }
  })

  /* ---------------- 正文图片：首图之后一律懒加载 ---------------- */
  // 一次性解码几十张大图是首次加载卡顿的主因，正文里除首图外都推迟到快进视口
  pageInit(function () {
  $$('.post-main img').forEach(function (img, i) {
    if (i > 0 && !img.getAttribute('loading')) img.setAttribute('loading', 'lazy')
    if (!img.getAttribute('decoding')) img.setAttribute('decoding', 'async')
  })
  })

  /* ---------------- 灯箱 ---------------- */
  var lb = $('#lightbox')
  if (lb) {
    var lbImg = $('.lb-img', lb)
    var lbCap = $('.lb-cap', lb)
    function closeLb () { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); lbImg.removeAttribute('src') }
    $('.lb-close', lb).addEventListener('click', closeLb)
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb() })
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('is-open')) closeLb() })
    var content = $('.post-main')
    if (content) content.addEventListener('click', function (e) {
      var img = e.target.closest('img')
      if (!img || img.closest('a') || img.classList.contains('no-lightbox')) return
      lbImg.src = img.currentSrc || img.src
      lbCap.textContent = img.alt || ''
      lb.classList.add('is-open')
      lb.setAttribute('aria-hidden', 'false')
    })
  }

  /* ---------------- 评论懒加载 ---------------- */
  pageInit(function () {
  var tw = $('#twikoo')
  var twCfg = window.__LIQUID_TWIKOO__
  if (tw && twCfg && twCfg.envId) {
    var booted = false
    var boot = function () {
      if (booted) return
      booted = true
      // PJAX 换页后脚本可能已经加载过，直接针对新的 #twikoo 再初始化一次
      if (window.twikoo && window.twikoo.init) {
        window.twikoo.init({ envId: twCfg.envId, el: '#twikoo' })
        return
      }
      var s = doc.createElement('script')
      s.src = twCfg.js
      s.onload = function () {
        if (window.twikoo && window.twikoo.init) window.twikoo.init({ envId: twCfg.envId, el: '#twikoo' })
      }
      doc.head.appendChild(s)
    }
    if ('IntersectionObserver' in window) {
      var co = new IntersectionObserver(function (es) {
        if (es.some(function (x) { return x.isIntersecting })) { boot(); co.disconnect() }
      }, { rootMargin: '300px' })
      co.observe(tw)
    } else boot()
  }
  })

  /* ---------------- 预取 / 空闲索引 ---------------- */
  var conn = navigator.connection || {}
  var saveData = conn.saveData || /2g/.test(conn.effectiveType || '')
  if (!saveData && 'requestIdleCallback' in window) {
    var seen = {}
    var prefetch = function (href) {
      if (!href || seen[href]) return
      if (href.indexOf('http') === 0 && href.indexOf(location.origin) !== 0) return
      if (/\.(png|jpe?g|gif|svg|webp|zip|pdf)$/i.test(href)) return
      seen[href] = 1
      var l = doc.createElement('link')
      l.rel = 'prefetch'; l.as = 'document'; l.href = href
      doc.head.appendChild(l)
    }
    doc.addEventListener('pointerover', function (e) {
      var a = e.target.closest('a[href]')
      if (!a) return
      // PJAX 生效时由它自己预热（同一份 fetch 缓存），不再叠一个 prefetch link
      if (canPjax) return
      requestIdleCallback(function () { prefetch(a.href) }, { timeout: 800 })
    }, { passive: true })
    // 搜索索引 gzip 后还有 260KB 左右，不能和首屏图片抢带宽：
    // 等 load（图片都下完）之后再空闲预取，3g 及以下只在打开搜索时才加载。
    var lightNet = /2g|3g/.test(conn.effectiveType || '')
    if (!lightNet) {
      var warmIndex = function () {
        requestIdleCallback(function () { loadIndex() }, { timeout: 6000 })
      }
      if (doc.readyState === 'complete') setTimeout(warmIndex, 800)
      else window.addEventListener('load', function () { setTimeout(warmIndex, 800) }, { once: true })
    }
  }

  $$('.post-main a[target="_blank"]').forEach(function (a) { a.rel = a.rel || 'noopener' })

  /* ---------------- PJAX：站内无刷新切页 + 柔和过渡 ---------------- */
  var pageBar = $('#pageBar')
  var mainEl = $('#main')
  var pjaxCache = {}
  var pjaxBusy = false
  var pjaxPending = null
  var canPjax = !!(window.fetch && window.DOMParser && window.history && history.pushState && mainEl)

  function bar (on) { if (pageBar) pageBar.classList.toggle('is-on', on) }

  // 切页提示：顶部小胶囊（不遮挡、不模糊、不接管点击）。
  // 延迟 260ms 才亮 —— 预取命中时通常 100ms 内就换完了，用户根本看不到它。
  var loaderEl = $('#pageLoader')
  var loaderTimer = null
  function loader (on) {
    if (loaderTimer) { clearTimeout(loaderTimer); loaderTimer = null }
    if (!loaderEl) return
    if (on) loaderTimer = setTimeout(function () { loaderEl.classList.add('is-on') }, 260)
    else loaderEl.classList.remove('is-on')
  }

  // 切页时把停留在屏幕上的浮层全部收起。
  // 设置面板/配色面板挂在 #main 之外，不主动关就会一直挂到下一篇去。
  function closeOverlays () {
    if (rightside) rightside.classList.remove('is-open')
    if (configBtn) configBtn.setAttribute('aria-expanded', 'false')
    if (palettePop) {
      palettePop.classList.remove('is-open')
      palettePop.setAttribute('aria-hidden', 'true')
    }
    if (paletteBtn) {
      paletteBtn.classList.remove('is-active')
      paletteBtn.setAttribute('aria-expanded', 'false')
    }
    var ctx = $('#liCtx')
    if (ctx) { ctx.classList.remove('is-open'); ctx.setAttribute('aria-hidden', 'true') }
    var sd = $('#searchDialog')
    if (sd && sd.open) sd.close()
  }

  // 只接管站内 HTML 页面跳转
  function navUrl (a) {
    if (!a || a.hasAttribute('data-no-pjax')) return null
    if (a.target && a.target !== '_self') return null
    if (a.hasAttribute('download')) return null
    var href = a.getAttribute('href')
    if (!href || href.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(href)) return null
    var url
    try { url = new URL(a.href, location.href) } catch (e) { return null }
    if (url.origin !== location.origin) return null
    if (url.pathname === location.pathname && url.search === location.search && !url.hash) return null
    if (/\.(png|jpe?g|gif|svg|webp|ico|zip|pdf|mp4|mp3|xml|json|txt)$/i.test(url.pathname)) return null
    return url
  }

  function loadHtml (url) {
    var key = url.pathname + url.search
    if (pjaxCache[key]) return Promise.resolve(pjaxCache[key])
    return fetch(key, { credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        return r.text()
      })
      .then(function (html) {
        pjaxCache[key] = html
        return html
      })
  }

  // 把新文档里需要的内容搬到当前文档
  function applyHtml (html, url) {
    var dom = new DOMParser().parseFromString(html, 'text/html')
    var next = dom.querySelector('#main')
    if (!next) throw new Error('no #main')

    mainEl.innerHTML = next.innerHTML

    // body 上的页面类型类名要跟着换；阅读模式/侧栏隐藏属于用户偏好，保留
    var keep = (doc.body.className.match(/\b(read-mode|aside-hidden)\b/g) || []).join(' ')
    doc.body.className = (dom.body ? dom.body.className : '') + (keep ? ' ' + keep : '')
    if (dom.title) doc.title = dom.title

    window.__LIQUID_CURRENT__ = url.pathname

    setNav(false)
    setTocPop(false)
    closeOverlays()
    if (dialog && dialog.open) dialog.close()
    var lbNow = $('#lightbox')
    if (lbNow && lbNow.classList.contains('is-open')) lbNow.classList.remove('is-open')
    lastY = -1
    // 页面级初始化（目录、代码条、图片骨架…）交给 navigate 在首帧画完之后再跑，
    // 否则大文档的初始化会把换页那一帧按住，看起来就是"顿一下"。
    setTimeout(measureDoc, 400)
    setTimeout(measureDoc, 1200)
  }

  // 换页过渡只做"淡入"：换 DOM 那一帧本身就是最贵的（大文档 innerHTML + 布局），
  // 再叠一层"先变暗再等等"只会让这段耗时被看见。让新内容以 .62 的亮度直接出现、
  // 再用 180ms 淡回 1，观感是"内容浮出来"，而不是"页面卡了一下"。
  function transitionIn () {
    if (reduced || !mainEl) return
    mainEl.classList.add('pjax-enter')
    void mainEl.offsetHeight
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { mainEl.classList.remove('pjax-enter') })
    })
  }

  function scrollToHash (hash) {
    if (!hash) return false
    var el = doc.getElementById(hash.replace(/^#/, ''))
    if (!el) return false
    var off = header ? header.offsetHeight + 12 : 12
    var y = Math.max(0, el.getBoundingClientRect().top + (window.scrollY || 0) - off)
    var prev = root.style.scrollBehavior
    root.style.scrollBehavior = 'auto'
    window.scrollTo(0, y)
    root.style.scrollBehavior = prev
    return true
  }

  var navGuard = null
  function navigate (url, opts) {
    opts = opts || {}
    // 上一跳还没结束就再点：记住最后一次，等这一跳收尾再走
    if (pjaxBusy) { pjaxPending = { url: url, opts: opts }; return }
    pjaxBusy = true
    closeOverlays()
    bar(true)
    loader(true)
    var fromY = window.scrollY
    var to = url.pathname + url.search + (url.hash || '')

    // 弱网兜底：连接被挂住时不能让用户一直看着旧页面。超时就退回原生跳转。
    if (navGuard) clearTimeout(navGuard)
    navGuard = setTimeout(function () {
      navGuard = null
      loader(false)
      bar(false)
      pjaxBusy = false
      location.href = to
    }, 12000)

    loadHtml(url).then(function (html) {
      if (navGuard) { clearTimeout(navGuard); navGuard = null }
      ;(function commit () {
        try {
          applyHtml(html, url)
        } catch (e) {
          location.href = to
          return
        }
        if (!opts.pop && history.pushState) {
          // 滚动位置要记在"即将离开"的那条历史项上，新条目从 0 开始。
          // 以前把 fromY 压进新条目，后退回来读到的是上一页的位置，等于没还原。
          try { history.replaceState({ pjax: 1, y: fromY }, '', location.href) } catch (e) {}
          history.pushState({ pjax: 1, y: 0 }, '', to)
        }
        // 滚动：后退优先还原原位置 > 锚点 > 顶部
        var restore = null
        if (opts.pop) {
          restore = typeof opts.y === 'number'
            ? opts.y
            : (scrollMem[url.pathname + url.search] || 0)
        }
        if (restore != null) {
          var prev = root.style.scrollBehavior
          root.style.scrollBehavior = 'auto'
          window.scrollTo(0, restore)
          root.style.scrollBehavior = prev
        } else if (!url.hash || !scrollToHash(url.hash)) {
          window.scrollTo(0, 0)
        }
        transitionIn()
        measureDoc()
        lastY = -1
        onScroll()
        // 首帧已经出去了，再补齐目录 / 代码条 / 图片骨架这些页面级增强
        setTimeout(runPageInits, 0)
        bar(false)
        loader(false)
        pjaxBusy = false
        if (pjaxPending) {
          var pend = pjaxPending
          pjaxPending = null
          navigate(pend.url, pend.opts)
        }
      })()
    }).catch(function () {
      // 拿不到就退回浏览器原生跳转，保证不会卡死
      if (navGuard) { clearTimeout(navGuard); navGuard = null }
      location.href = to
    })
  }

  if (canPjax) {
    goTo = function (u) {
      try { navigate(new URL(u, location.href)) } catch (e) { location.href = u }
    }
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      var url = navUrl(e.target.closest('a[href]'))
      if (!url) return
      e.preventDefault()
      navigate(url)
    })

    window.addEventListener('popstate', function (ev) {
      var st = ev.state || {}
      navigate(new URL(location.href), { pop: true, y: typeof st.y === 'number' ? st.y : null })
    })

    // 手指/鼠标一碰就把 HTML 抓进内存，点击时基本是瞬开。
    // 不再等 requestIdleCallback：主线程忙的时候它能拖到 1 秒后才发请求，
    // 那 1 秒就是"点了没反应"的来源。
    var warm = {}
    function warmLink (a) {
      var url = navUrl(a)
      if (!url) return
      var key = url.pathname + url.search
      if (warm[key] || pjaxCache[key]) return
      warm[key] = 1
      loadHtml(url).catch(function () {})
    }
    var warmBind = function (e) {
      var t = e.target
      if (!t || !t.closest) return
      var a = t.closest('a[href]')
      if (a) warmLink(a)
    }
    doc.addEventListener('pointerover', warmBind, { passive: true })
    doc.addEventListener('pointerdown', warmBind, { passive: true })
    doc.addEventListener('focusin', warmBind, { passive: true })

    // 手机没有 hover：视口里露出来的文章先抓 2 篇，点下去就是瞬开。
    // 只抓正文链接（卡片里的分类/标签链接不算），并且按路径去重 ——
    // 之前一张卡片自带缩略图 + 标题两个链接，预算瞬间被同一篇文章吃光。
    if ('IntersectionObserver' in window && !saveData) {
      var pvObs = null
      pageInit(function () {
        if (pvObs) pvObs.disconnect()
        var budget = 2
        var queued = {}
        pvObs = new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            if (!en.isIntersecting || budget <= 0) return
            pvObs.unobserve(en.target)
            var url = navUrl(en.target)
            if (!url) return
            var key = url.pathname + url.search
            if (queued[key] || pjaxCache[key]) return
            queued[key] = 1
            budget--
            warmLink(en.target)
          })
        }, { rootMargin: '120px' })
        $$('.feed-thumb[href], .feed-title a[href], .post-pager a[href], .pp-link[href]').forEach(function (a) { pvObs.observe(a) })
      })
    }
  } else {
    // 老浏览器：保留原来的进度条提示
    doc.addEventListener('click', function (e) {
      if (reduced || e.defaultPrevented || e.button !== 0) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      if (navUrl(e.target.closest('a[href]'))) {
        bar(true)
        doc.body.classList.add('is-leaving')
      }
    }, true)
  }
  window.addEventListener('pageshow', function () {
    doc.body.classList.remove('is-leaving')
    bar(false)
    loader(false)
    pjaxBusy = false
  })

  /* ---------------- 多配色方案 ---------------- */
  var PALETTES = [
    { key: '', name: 'Liquid 青绿', color: '#059e8e' },
    { key: 'claude', name: 'Claude 暖陶', color: '#c15f3c' },
    { key: 'ocean', name: 'Ocean 海蓝', color: '#2563a8' },
    { key: 'forest', name: 'Forest 森绿', color: '#3a8a58' },
    { key: 'sunset', name: 'Sunset 落日', color: '#e0662f' },
    { key: 'mono', name: 'Mono 墨灰', color: '#3c4a59' },
    { key: 'azure', name: 'Azure 天青', color: '#0d8b9c' },
    { key: 'ember', name: 'Ember 琥珀', color: '#b06a2c' }
  ]
  var palettePop = $('#palettePop')
  var paletteBtn = $('#railPalette')
  var paletteGrid = $('#paletteGrid')
  var paletteCurrent = $('#paletteCurrent')
  var PKEY = 'liquid-palette'
  var PLOCK = 'liquid-palette-locked'
  // 只负责把配色画到页面上（不写存储）
  function paintPalette (key) {
    if (key) root.dataset.palette = key
    else root.removeAttribute('data-palette')
    if (paletteGrid) $$('.pp-item', paletteGrid).forEach(function (el) {
      el.classList.toggle('is-active', (el.dataset.key || '') === key)
    })
    var found = PALETTES.filter(function (p) { return p.key === key })[0]
    if (paletteCurrent) paletteCurrent.textContent = found ? found.name : 'Liquid 青绿'
  }
  // 用户手动选择：记住并锁住随机
  function applyPalette (key) {
    paintPalette(key)
    try {
      localStorage.setItem(PKEY, key)
      localStorage.setItem(PLOCK, '1')
    } catch (e) {}
  }
  if (paletteGrid) {
    PALETTES.forEach(function (p) {
      var item = doc.createElement('button')
      item.type = 'button'
      item.className = 'pp-item'
      item.dataset.key = p.key
      item.style.setProperty('--pp-color', p.color)
      item.innerHTML = '<span class="pp-dot"></span><span>' + p.name + '</span>'
      item.addEventListener('click', function () { applyPalette(p.key) })
      paletteGrid.appendChild(item)
    })
    paintPalette(root.dataset.palette || '')
  }
  // 回到随机：清掉手动锁定，立刻换一套
  var paletteRandom = $('#paletteRandom')
  if (paletteRandom) {
    paletteRandom.addEventListener('click', function () {
      try {
        localStorage.removeItem(PLOCK)
        localStorage.removeItem(PKEY)
      } catch (e) {}
      var now = root.dataset.palette || ''
      var pool = PALETTES.filter(function (p) { return p.key !== now })
      var pick = pool[Math.floor(Math.random() * pool.length)] || PALETTES[0]
      paintPalette(pick.key)
      try { sessionStorage.setItem('liquid-palette-random', pick.key) } catch (e) {}
    })
  }
  function setPalettePop (open) {
    if (!palettePop) return
    palettePop.classList.toggle('is-open', !!open)
    palettePop.setAttribute('aria-hidden', open ? 'false' : 'true')
    if (paletteBtn) {
      paletteBtn.classList.toggle('is-active', !!open)
      paletteBtn.setAttribute('aria-expanded', open ? 'true' : 'false')
    }
  }
  if (paletteBtn) paletteBtn.addEventListener('click', function (e) {
    e.stopPropagation()
    setTocPop(false)
    setPalettePop(!palettePop.classList.contains('is-open'))
  })
  var paletteClose = $('#paletteClose')
  if (paletteClose) paletteClose.addEventListener('click', function () { setPalettePop(false) })
  doc.addEventListener('click', function (e) {
    if (!palettePop || !palettePop.classList.contains('is-open')) return
    if (palettePop.contains(e.target) || (paletteBtn && paletteBtn.contains(e.target))) return
    setPalettePop(false)
  })
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setPalettePop(false) })

  /* ---------------- 随机文章 ---------------- */
  // 文章表是 { p: 路径, t: 标题 }，随机时顺手把标题报出来（提示条在 PJAX 换页后仍然显示）
  var POSTS = window.__LIQUID_POSTS__ || []
  function randomPost () {
    // 当前页每次都现取：PJAX 换页后 __LIQUID_CURRENT__ 会被更新，不能在启动时缓存
    var cur = window.__LIQUID_CURRENT__ || location.pathname
    var pool = POSTS.filter(function (it) { return it && it.p && it.p !== cur && it.p !== location.pathname })
    if (!pool.length) { toastFrom(['已经在最后一站啦，先歇会儿 <b>✦</b>']); return }
    var pick = pool[Math.floor(Math.random() * pool.length)]
    var label = pick.t ? esc(pick.t.length > 18 ? pick.t.slice(0, 18) + '…' : pick.t) : '一篇'
    toastFrom([
      '骰子落定，翻开《' + label + '》 <b>✦</b>',
      '随机到《' + label + '》，走起 <b>◇</b>',
      '不看目录，直接读《' + label + '》 <b>◈</b>'
    ])
    goTo(pick.p)
  }
  var randomBtn = $('#randomBtn')
  if (randomBtn) randomBtn.addEventListener('click', randomPost)

  /* ---------------- 自定义右键菜单 ---------------- */
  ;(function contextMenu () {
    var menu = $('#liCtx')
    if (!menu) return
    var items = $$('.li-ctx-item', menu)
    function openMenu (x, y) {
      menu.classList.add('is-open')
      menu.setAttribute('aria-hidden', 'false')
      // 先显示再量尺寸，做视口边缘翻转
      var w = menu.offsetWidth, h = menu.offsetHeight
      var nx = Math.min(x, window.innerWidth - w - 8)
      var ny = Math.min(y, window.innerHeight - h - 8)
      menu.style.left = Math.max(8, nx) + 'px'
      menu.style.top = Math.max(8, ny) + 'px'
    }
    function closeMenu () { menu.classList.remove('is-open'); menu.setAttribute('aria-hidden', 'true') }

    doc.addEventListener('contextmenu', function (e) {
      // Ctrl / Cmd + 右键、输入框、可选文本都放行系统原生菜单
      if (e.ctrlKey || e.metaKey) return
      var t = e.target
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      // 触屏（无精确悬停）不拦截，避免长按图片等场景出问题
      if (window.matchMedia && !matchMedia('(hover: hover) and (pointer: fine)').matches) return
      e.preventDefault()
      closeMenu()
      openMenu(e.clientX, e.clientY)
    })
    doc.addEventListener('click', function (e) { if (!menu.contains(e.target)) closeMenu() })
    window.addEventListener('blur', closeMenu)
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu() })

    // 右键「换个配色」直接切到下一套，而不是只弹设置面板
    function cyclePalette () {
      var now = root.dataset.palette || ''
      var idx = -1
      PALETTES.forEach(function (p, i) { if (p.key === now) idx = i })
      var next = PALETTES[(idx + 1) % PALETTES.length] || PALETTES[0]
      applyPalette(next.key)
      var found = PALETTES.filter(function (p) { return p.key === next.key })[0]
      toastFrom([
        '换上了 <b>' + (found ? found.name : next.name) + '</b>，看着还顺眼吗',
        '配色已更新 · <b>' + (found ? found.name : next.name) + '</b> ✦'
      ])
    }
    items.forEach(function (it) {
      it.addEventListener('click', function (e) {
        // 阻止冒泡到 document，否则刚弹出的配色面板会被外层点击监听立刻关掉
        e.stopPropagation()
        var act = it.dataset.act
        var smooth = root.dataset.ctxSmooth === '1' && !reduced
        var behavior = smooth ? 'smooth' : 'auto'
        closeMenu()
        if (act === 'top') window.scrollTo({ top: 0, behavior: behavior })
        else if (act === 'bottom') window.scrollTo({ top: doc.documentElement.scrollHeight, behavior: behavior })
        else if (act === 'random') randomPost()
        else if (act === 'theme') { if (themeBtn) themeBtn.click() }
        else if (act === 'palette') cyclePalette()
        else if (act === 'copylink') {
          copyText(location.href, function () { toastFrom(['链接已收好，去分享吧 <b>◇</b>', '地址复制完成 <b>✦</b>']) })
        } else if (act === 'search') openSearch()
        else if (act === 'coffee') {
          var n = Math.floor(Math.random() * 100) + 1
          toastFrom(['今日幸运值 <b>' + n + '%</b>，适合读点好文章', '欧气检测：<b>' + n + '</b>，据说超过 60 就是好日子', '幸运指数 <b>' + n + '</b>，先收藏再看 ✦'])
        }
      })
    })
    // 键盘快捷键：仅在菜单打开时响应单键
    doc.addEventListener('keydown', function (e) {
      if (!menu.classList.contains('is-open')) return
      if (/INPUT|TEXTAREA/.test((e.target.tagName || ''))) return
      var map = { t: 'top', b: 'bottom', r: 'random', d: 'theme', p: 'palette', c: 'copylink', '/': 'search' }
      var act = map[e.key.toLowerCase()]
      if (!act) return
      var target = items.filter(function (it) { return it.dataset.act === act })[0]
      if (target) { e.preventDefault(); target.click() }
    })
  })()

  /* ---------------- 滚动性能模式 ---------------- */
  ;(function scrollPerf () {
    var timer = 0
    var active = false
    function leave () {
      if (!active) return
      active = false
      root.classList.remove('is-scrolling')
      if (window.__liCarScroll) window.__liCarScroll(false)
    }
    window.addEventListener('scroll', function () {
      if (!active) {
        active = true
        root.classList.add('is-scrolling')
        if (window.__liCarScroll) window.__liCarScroll(true)
      }
      clearTimeout(timer)
      timer = setTimeout(leave, 180)
    }, { passive: true })
    window.addEventListener('blur', leave)
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) leave() })
  })()

  /* ---------------- 鼠标跟随光标（圆点即时跟随 + 外框缓动跟随） ---------------- */
  ;(function cursorFollow () {
    if (root.dataset.cursor !== '1' || reduced) return
    if (typeof requestAnimationFrame !== 'function') return
    // 只给精确指针设备用：触屏 / 无悬停能力直接跳过，元素都不创建
    if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return

    var cs = getComputedStyle(root)
    var dotSize = parseFloat(cs.getPropertyValue('--li-cur-dot')) || 6
    var ringSize = parseFloat(cs.getPropertyValue('--li-cur-ring')) || 24

    var dot = doc.createElement('div')
    dot.className = 'li-cur-dot'
    dot.innerHTML = '<i></i>'

    var ring = doc.createElement('div')
    ring.className = 'li-cur-ring'
    ring.innerHTML = '<i><svg viewBox="0 0 47 47" fill="none" aria-hidden="true">' +
      '<path d="M42.42 42.42C38.84 46 33.36 46 23.5 46c-9.86 0-15.34 0-18.92-3.58C1 38.84 1 33.36 1 23.5 1 13.64 1 8.16 4.58 4.58 8.16 1 13.64 1 23.5 1c9.86 0 15.34 0 18.92 3.58C46 8.16 46 13.64 46 23.5c0 9.86 0 15.34-3.58 18.92z" ' +
      'stroke="currentColor" stroke-width="1.7" vector-effect="non-scaling-stroke"/></svg></i>'

    doc.body.appendChild(dot)
    doc.body.appendChild(ring)
    if (root.dataset.cursorHideCfg === '1') root.dataset.cursorHide = '1'

    var tx = -999, ty = -999, rx = -999, ry = -999
    var raf = 0, started = false, firstMove = true

    function place (el, x, y, size) {
      el.style.transform = 'translate3d(' + (x - size / 2).toFixed(2) + 'px,' + (y - size / 2).toFixed(2) + 'px,0)'
    }
    function frame () {
      rx += (tx - rx) * 0.24
      ry += (ty - ry) * 0.24
      if (Math.abs(tx - rx) < 0.25 && Math.abs(ty - ry) < 0.25) {
        rx = tx; ry = ty
        place(ring, rx, ry, ringSize)
        raf = 0
        return
      }
      place(ring, rx, ry, ringSize)
      raf = requestAnimationFrame(frame)
    }
    function show () { if (!started) { started = true; root.classList.add('cur-ready') } }
    function hide () { started = false; root.classList.remove('cur-ready', 'cur-down') }

    window.addEventListener('mousemove', function (e) {
      tx = e.clientX
      ty = e.clientY
      place(dot, tx, ty, dotSize)
      // 首次移动（含页面切换后的第一次）直接把外圈也放到位，
      // 不再从 -999 慢慢追过来，避免切完页要“缓一会”才跟手
      if (firstMove) {
        firstMove = false
        rx = tx; ry = ty
        place(ring, rx, ry, ringSize)
      }
      show()
      if (!raf) raf = requestAnimationFrame(frame)
    }, { passive: true })

    window.addEventListener('mousedown', function () { root.classList.add('cur-down') }, true)
    window.addEventListener('mouseup', function () { root.classList.remove('cur-down') }, true)
    doc.addEventListener('mouseleave', hide)
    window.addEventListener('blur', hide)
    // 页面切走时不残留；bfcache 返回时下一次移动重新吸附，不追赶旧坐标
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) hide() })
    window.addEventListener('pageshow', function () { firstMove = true; hide() })
  })()

  /* 首屏跑一遍页面级初始化；之后每次 PJAX 换页由 applyHtml 调用 runPageInits() */
  runPageInits()

  // 方便调试 / 外部调用
  window.LIQUID = { refresh: runPageInits, toast: showToast, copy: copyText }
})()
