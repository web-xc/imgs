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

function initLegacyStyle () {
  categoriesBarActive()
  topCategoriesBarScroll()
  bindScrollPercent()
  bindNavSticky()
  percent()
}

initLegacyStyle()

/* pjax 切页后重新初始化（v5 的切页不会重跑上面的代码） */
document.addEventListener('pjax:complete', initLegacyStyle)
