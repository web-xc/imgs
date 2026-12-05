/**
 * site-init.js —— 原站交互脚本（本地化 + 适配 Butterfly 5.x）
 *
 * 原版来自 https://npm.elemecdn.com/webxc@1.0.16/css/style.js，是写给
 * Butterfly 4 的。5.x 把 activateDarkMode / saveToLocal 等全局函数收进了
 * btf 命名空间，直接沿用旧脚本会覆盖主题自己的切换逻辑并抛错。
 * 这里保留原有交互（复制提示、F12 提示、分类条高亮），只替换失效的 API。
 */

/* ---------- 复制提示 ---------- */
document.addEventListener('copy', function () {
  if (window.btf && btf.snackbarShow) {
    btf.snackbarShow('复制成功，请遵循GPL协议', false, 3000)
  }
})

/* ---------- F12 提示 ---------- */
window.addEventListener('keydown', function (e) {
  if (e.keyCode === 123 && window.btf && btf.snackbarShow) {
    btf.snackbarShow('开发者模式已打开，请遵循GPL协议', false, 3000)
  }
})

/* ---------- 日间 / 夜间切换 ----------
   主题 nav 的按钮写的是 onclick="switchDarkMode()"，5.x 自身不再提供该函数。
   优先走 btf 的实现（会一并处理评论组件主题），失败则退化为直接切属性。 */
function switchDarkMode () {
  const root = document.documentElement
  const isDark = root.getAttribute('data-theme') === 'dark'
  const next = isDark ? 'light' : 'dark'
  // 注意：主题用 const GLOBAL_CONFIG = {...} 声明，它不会成为 window 的属性，
  // 因此这里必须直接读裸变量，用 window.GLOBAL_CONFIG 会永远取到 undefined
  // （之前导航栏右上角的夜间模式按钮切换后没有底部提示，就是这里判断失效）
  const snackbar = typeof GLOBAL_CONFIG !== 'undefined' ? GLOBAL_CONFIG.Snackbar : null

  try {
    if (window.btf && typeof btf.activateDarkMode === 'function') {
      isDark ? btf.activateLightMode() : btf.activateDarkMode()
      btf.saveToLocal && btf.saveToLocal.set('theme', next, 2)
    } else {
      throw new Error('btf.activateDarkMode 不可用')
    }
  } catch (e) {
    root.setAttribute('data-theme', next)
    try {
      localStorage.setItem('theme', JSON.stringify({ value: next, expire: Date.now() + 2 * 864e5 }))
    } catch (_) {}
  }

  if (snackbar) {
    btf && btf.snackbarShow && btf.snackbarShow(isDark ? snackbar.night_to_day : snackbar.day_to_night)
  }

  typeof utterancesTheme === 'function' && utterancesTheme()
  typeof changeGiscusTheme === 'function' && changeGiscusTheme()
  typeof FB === 'object' && window.loadFBComment()
  typeof runMermaid === 'function' && window.runMermaid()
}

/* ---------- 首页分类条：高亮当前分类 ---------- */
function categoriesBarActive () {
  const bar = document.querySelector('#category-bar')
  if (!bar) return

  let pathname = decodeURIComponent(window.location.pathname)

  if (pathname === '/') {
    const home = document.getElementById('首页')
    home && home.classList.add('select')
    return
  }

  if (!/\/categories\/.*?\//.test(pathname)) return

  const nowCategorie = pathname.split('/')[2]
  const target = document.getElementById(nowCategorie)
  target && target.classList.add('select')
}

/* ---------- 分类条：鼠标滚轮横向滚动 ---------- */
function topCategoriesBarScroll () {
  const xscroll = document.getElementById('category-bar-items')
  if (!xscroll) return

  xscroll.addEventListener('mousewheel', function (e) {
    const v = -e.wheelDelta / 2
    xscroll.scrollLeft += v
    e.preventDefault()
  }, false)
}

/* ---------- 阅读进度（与原站 style.js 完全一致）----------
   原站做法：
   1) 导航栏的 #percent 显示整数百分比（左上角那个回顶胶囊）；
   2) 右下角 #go-up 按钮在 0~95% 时把箭头换成数字，96% 以上再换回箭头。
   之前自创的「进度环」并不是原站效果，已删除。 */
function percent () {
  const doc = document.documentElement
  const top = doc.scrollTop || window.pageYOffset || 0
  const height = Math.max(
    document.body.scrollHeight,
    doc.scrollHeight,
    document.body.offsetHeight,
    doc.offsetHeight,
    document.body.clientHeight,
    doc.clientHeight
  ) - doc.clientHeight

  let result = height > 0 ? Math.round((top / height) * 100) : 0
  if (result > 99) result = 99

  const navPercent = document.querySelector('#nav-totop #percent')
  if (navPercent) navPercent.textContent = result

  const goUp = document.getElementById('go-up')
  if (!goUp) return

  const icon = goUp.querySelector('i')
  const num = goUp.querySelector('#percent')
  if (!icon || !num) return

  if (result <= 95) {
    icon.style.display = 'none'
    num.style.display = 'block'
    num.textContent = result
  } else {
    num.style.display = 'none'
    icon.style.display = 'block'
  }
}

/* ---------- 固定导航栏的显隐兜底 ----------
   主题 4.x 的 scrollCollect 用的是「节流 + 前后两次位置比较」，
   一次跳跃式滚动（点锚点、快速甩动、pjax 落地后回滚）可能只触发一个事件，
   被节流吞掉后 #page-header 会停在 nav-fixed 但没有 nav-visible 的状态 ——
   导航条收在 -60px 外，看起来就像「只有回到顶部才有导航/图标」。

   这里在滚动停止后（180ms 无事件）再做一次最终校正：
   - 距顶 56px 以上：加 nav-fixed，并根据最后一段滚动方向决定是否展开；
   - 回到 0：两个类都摘掉。
   主题自身的事件仍然负责即时反馈，两者结论一致，不会打架。 */
function bindNavSticky () {
  if (window.__btfNavBound) return
  window.__btfNavBound = true

  let prevY = window.scrollY || 0
  let timer = null

  window.addEventListener('scroll', function () {
    const y = window.scrollY || document.documentElement.scrollTop || 0
    if (y === prevY) return

    const goingUp = y < prevY
    prevY = y

    clearTimeout(timer)
    timer = setTimeout(function () {
      const header = document.getElementById('page-header')
      if (!header) return
      if (y > 56) {
        header.classList.add('nav-fixed')
        // 最后一段是向上滚动才展开导航；向下继续收纳
        header.classList.toggle('nav-visible', goingUp)
      } else if (y === 0) {
        header.classList.remove('nav-fixed', 'nav-visible')
      }
    }, 180)
  }, { passive: true })

  // pjax 换页后滚动位置归零，把上一页残留的固定态清掉
  document.addEventListener('pjax:complete', function () {
    prevY = window.scrollY || 0
    clearTimeout(timer)
    const header = document.getElementById('page-header')
    if (!header) return
    if (prevY === 0) header.classList.remove('nav-fixed', 'nav-visible')
  })
}

/* ---------- 滚动进度：事件只绑一次，切页后复用 ---------- */
function bindScrollPercent () {
  if (window.__btfPercentBound) return
  window.__btfPercentBound = true
  // 原站是 window.onscroll = percent，会覆盖别的 onscroll；
  // 这里用 addEventListener，效果一致且不抢占
  window.addEventListener('scroll', percent, { passive: true })
  window.addEventListener('resize', percent, { passive: true })
}

/* ---------- 页面预取：把 pjax 的 700ms 往返提前到「还没点」的时候 ----------
 *
 * 现状：站点走 pjax，切页时要先 XHR 拉一整页 HTML。线上 HTML 由 Cloudflare
 * 回源 GitHub Pages（cf-cache-status: DYNAMIC），TTFB 1.0~2.3s，实测切一次页
 * 内容出现要 730ms，其中 719ms 全花在这一个 XHR 上，DOM 渲染本身只要几十毫秒。
 *
 * 而 HTML 带 Cache-Control: max-age=600 —— 只要提前把页面抓进 HTTP 缓存，
 * pjax 的同一个 XHR 就会命中缓存（实测 11ms）。所以这里做三件事：
 *
 *   1) 视口预取：滚动到可见的文章链接，进视口就预取，最多 4 个（手机 3 个）；
 *   2) 悬停 / 按下预取：鼠标移上去、手指按下立刻预取，兜住视口没覆盖到的链接；
 *   3) 省流量：saveData 或 2G/慢速网络直接不预取，避免拿用户流量换速度。
 *
 * 只用 fetch()，响应体丢掉，浏览器把结果留在 HTTP 缓存里给 pjax 用。
 */
function bindPrefetch () {
  if (window.__btfPrefetchBound) return
  window.__btfPrefetchBound = true

  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection
  if (navigator.onLine === false) return
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return

  var isPhone = window.matchMedia('(max-width: 768px)').matches
  var LIMIT = isPhone ? 3 : 4
  var seen = Object.create(null)
  var count = 0

  // 只预取「页面」，不预取图片 / 附件 / 锚点 / 外链
  function target (a) {
    if (!a || !a.href) return ''
    if (a.target && a.target !== '_self') return ''
    if (a.hasAttribute('download') || a.getAttribute('rel') === 'nofollow') return ''
    if (a.host !== location.host) return ''
    var url = a.href.split('#')[0]
    if (!url || url === location.href.split('#')[0]) return ''
    if (!/\/($|\?)|\/index\.html$|\.html$/.test(url)) return ''
    return url
  }

  function warm (url) {
    if (!url || seen[url] || count >= LIMIT) return
    seen[url] = 1
    count++
    try {
      // priority 只在较新的 Chrome 上生效，其余浏览器会忽略这个字段
      fetch(url, { credentials: 'same-origin', priority: 'low' })['catch'](function () {})
    } catch (e) {}
  }

  function warmFrom (el) {
    var a = el && el.closest ? el.closest('a[href]') : null
    if (a) warm(target(a))
  }

  // 1) 视口预取。按「用户最可能点的顺序」挑候选：
  //    文章卡片 > 翻页 > 侧栏 > 其余（导航菜单排在最后，
  //    因为菜单一共就几个链接，用户很少连着点两次）。
  if ('IntersectionObserver' in window) {
    var GROUPS = [
      '#recent-posts .article-title',
      '#recent-posts .post_cover a[href]',
      '.pagination a[href]',
      '#aside-content a[href]',
      'a[href]'
    ]

    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (!entries[i].isIntersecting) continue
        warm(target(entries[i].target))
        io.unobserve(entries[i].target)
        if (count >= LIMIT) break
      }
    }, { rootMargin: '200px 0px' })

    var observe = function () {
      // 只观察优先级最高的若干个，避免 200 个链接全挂上观察器
      var picked = []
      var pickedSet = Object.create(null)
      for (var g = 0; g < GROUPS.length && picked.length < LIMIT + 2; g++) {
        var links = document.querySelectorAll(GROUPS[g])
        for (var i = 0; i < links.length && picked.length < LIMIT + 2; i++) {
          var url = target(links[i])
          if (!url || pickedSet[url] || seen[url]) continue
          pickedSet[url] = 1
          picked.push(links[i])
        }
      }
      for (var k = 0; k < picked.length; k++) io.observe(picked[k])
    }

    // 等首屏渲染完再扫，别和图片抢带宽
    if (window.requestIdleCallback) requestIdleCallback(observe, { timeout: 1500 })
    else setTimeout(observe, 800)

    document.addEventListener('pjax:complete', function () {
      count = 0
      if (window.requestIdleCallback) requestIdleCallback(observe, { timeout: 1500 })
      else setTimeout(observe, 500)
    })
  }

  // 2) 悬停 / 按下：即时兜底
  var onIntent = function (e) { warmFrom(e.target) }
  document.addEventListener('mouseover', onIntent, { passive: true })
  document.addEventListener('pointerdown', onIntent, { passive: true })
  document.addEventListener('touchstart', onIntent, { passive: true })
}

function initLegacyStyle () {
  categoriesBarActive()
  topCategoriesBarScroll()
  bindScrollPercent()
  bindNavSticky()
  bindPrefetch()
  percent()
}

initLegacyStyle()

/* pjax 切页后重新初始化（v5 的切页不会重跑上面的代码） */
document.addEventListener('pjax:complete', initLegacyStyle)
