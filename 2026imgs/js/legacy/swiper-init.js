/* swiper 轮播初始化 —— 与原站 swiper_init.js 一致（Swiper 5.4.5 / effect: fade）
 *
 * 原站参数：spaceBetween 30、effect fade、loop、autoplay 3s、mousewheel、
 *          分页 .blog-slider__pagination、左右按钮 .swiper-button-prev/next。
 * 之前改成 effect:'slide' 是为了绕开「多张背景叠在一起」，但那等于换了个组件，
 * 视觉与原站完全不同——现在按原站写法回到 fade。
 *
 * 与上游的差别（都是为了不白载 137KB）：
 *   1) 页面没有 .blog-slider（pjax 切到非首页）时直接 return，
 *      原版无条件 new Swiper 会抛 el is undefined；也不再为此去下载 Swiper。
 *   2) 轮播样式与 swiper.min.js 只在真要挂轮播的页面预置；其余页面由构建过滤器
 *      themes/butterfly/scripts/filters/perf.js 把 URL 挂到本标签的 data-swiper-*
 *      上，pjax 切回首页时在这里按需补下载。
 *   3) 容器上已有实例时先销毁再重建，避免 pjax 重复初始化。
 *   4) 打开 fadeEffect.crossFade —— 原站配置下（fade + loop）旧幻灯片不会淡出，
 *      切几次就叠成一片，这是之前「banner 偶尔糊掉」的真因，详见下方构造参数处的注释。
 */
(function () {
  var self = document.currentScript
  if (!self || !self.getAttribute) {
    self = document.querySelector('script[src*="swiper-init"][data-swiper-js]')
  }
  var cssUrls = ((self && self.getAttribute('data-swiper-css')) || '').split('|').filter(Boolean)
  var jsUrl = self && self.getAttribute('data-swiper-js')

  function boot() {
    if (typeof Swiper === 'undefined') return

    var container = document.querySelector('.blog-slider')
    if (!container) return

    if (container.swiper) {
      try {
        container.swiper.destroy(true, true)
      } catch (e) {}
    }

    var swiper = new Swiper('.blog-slider', {
      passiveListeners: true,
      spaceBetween: 30,
      effect: 'fade',
      // 不加 crossFade 的话，Swiper 5.4.5 在 loop + fade 下只给新幻灯片加透明度，
      // 老幻灯片永远停在不透明状态：切 3 次就有 4 张叠在一起，标题糊成一团。
      // 实测（computed opacity）：旧幻灯片 1.00 保持不动，新幻灯片 0→1 淡入；
      // 加上之后才是真正的交叉淡入淡出（1.00 → 0.89 → 0.33 → 0.05 → 0）。
      fadeEffect: { crossFade: true },
      loop: true,
      autoplay: {
        disableOnInteraction: false,
        delay: 3000
      },
      mousewheel: true,
      pagination: {
        el: '.blog-slider__pagination',
        clickable: true
      },
      navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev'
      }
    })

    if (!swiper.el) return

    swiper.el.onmouseenter = function () {
      swiper.autoplay.stop()
    }
    swiper.el.onmouseleave = function () {
      swiper.autoplay.start()
    }
  }

  // 已就绪（正常首页，或 pjax 之前已经加载过）
  if (typeof Swiper !== 'undefined') return boot()

  // 这一页不挂轮播：一个字节都不下载
  if (!document.querySelector('.blog-slider')) return
  if (!jsUrl || window.__swiperLoading) return
  window.__swiperLoading = true

  function loadScript() {
    var s = document.createElement('script')
    s.src = jsUrl
    s.onload = function () {
      window.__swiperLoading = false
      boot()
    }
    s.onerror = function () {
      window.__swiperLoading = false
    }
    document.head.appendChild(s)
  }

  // 样式先到位再初始化：轮播要靠这些规则算宽高，抢跑会算出 0
  var cssLeft = cssUrls.length
  if (!cssLeft) return loadScript()

  cssUrls.forEach(function (href) {
    var link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    var done = function () {
      if (--cssLeft > 0) return
      loadScript()
    }
    link.onload = done
    link.onerror = done
    document.head.appendChild(link)
  })
})()
