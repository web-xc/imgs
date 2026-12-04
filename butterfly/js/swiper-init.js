/* swiper 轮播初始化 —— 与原站 swiper_init.js 完全一致（Swiper 5.4.5 / effect: fade）
 *
 * 原站参数：spaceBetween 30、effect fade、loop、autoplay 3s、mousewheel、
 *          分页 .blog-slider__pagination、左右按钮 .swiper-button-prev/next。
 * 之前改成 effect:'slide' 是为了绕开「多张背景叠在一起」，但那等于换了个组件，
 * 视觉与原站完全不同——现在按原站写法回到 fade。
 *
 * 仅新增两处防御：
 *   1) 页面没有 .blog-slider（pjax 切到非首页）时直接 return，
 *      原版无条件 new Swiper 会抛 el is undefined；
 *   2) 若容器上已有实例，先销毁再重建，避免 pjax 重复初始化。
 */
(function () {
  if (typeof Swiper === 'undefined') return

  const container = document.querySelector('.blog-slider')
  if (!container) return

  if (container.swiper) {
    try {
      container.swiper.destroy(true, true)
    } catch (e) {}
  }

  const swiper = new Swiper('.blog-slider', {
    passiveListeners: true,
    spaceBetween: 30,
    effect: 'fade',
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
})()
