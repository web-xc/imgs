/**
 * runtime-compat.js —— Butterfly 5.x 模板 / 主题插件 与 4.x 运行时的兼容层
 *
 * 背景：站点的模板层保留了原站（Butterfly 4 构建）的结构与外观，运行时
 * 的 theme-main.js / theme-utils.js 也是与之一致的版本；但主题目录里有一部分 5.x 的
 * 内联脚本（评论、Mermaid、KaTeX、图库等）会调用 btf.addGlobalFn /
 * btf.getScript / btf.getCSS / btf.saveToLocal 这些 5.x 才有的方法。
 *
 * 这个文件把这些方法以「兼容实现」补到 btf 上，让 5.x 的内联脚本在
 * 4.x 运行时下也能正常工作，从而不丢功能（评论、公式、图表、搜索等）。
 *
 * 加载时机：
 *   1) <head> 里先加载一次 → 给 body 里更早执行的内联脚本兜底（挂到 window.btf）
 *   2) main.js / utils.js 之后再加载一次 → 把方法合并进真正的 btf 对象
 */
(function () {
  'use strict'

  const globalFn = (window.globalFn = window.globalFn || {})

  const shims = {
    /* 5.x：注册一个「切页后执行」的回调，例如评论、Mermaid 重载 */
    addGlobalFn: function (type, fn, id) {
      if (!type || typeof fn !== 'function') return
      if (!globalFn[type]) globalFn[type] = {}
      globalFn[type][id || fn.name || 'fn' + Object.keys(globalFn[type]).length] = fn
    },

    /* 5.x：移除某类回调（单个或整组） */
    removeGlobalFnEvent: function (type, id) {
      if (!globalFn[type]) return
      if (id) delete globalFn[type][id]
      else delete globalFn[type]
    },

    /* 5.x：执行某类回调 */
    runGlobalFn: function (type) {
      const group = globalFn[type]
      if (!group) return
      Object.keys(group).forEach(function (k) {
        try {
          group[k]()
        } catch (err) {
          console.debug('globalFn[' + type + '] failed:', err)
        }
      })
    },

    /* 5.x：按需加载外部脚本，返回 Promise */
    getScript: function (url, attr) {
      return new Promise(function (resolve, reject) {
        if (!url) return resolve()
        const exist = document.querySelector('script[src="' + url + '"]')
        if (exist) return resolve()
        const s = document.createElement('script')
        s.src = url
        if (attr && typeof attr === 'object') {
          Object.keys(attr).forEach(function (k) { s.setAttribute(k, attr[k]) })
        }
        s.onload = resolve
        s.onerror = reject
        document.head.appendChild(s)
      })
    },

    /* 5.x：按需加载样式表 */
    getCSS: function (url, id) {
      return new Promise(function (resolve) {
        if (!url) return resolve()
        const key = id || url
        if (document.getElementById(key)) return resolve()
        const l = document.createElement('link')
        l.rel = 'stylesheet'
        l.href = url
        if (id) l.id = id
        l.onload = resolve
        l.onerror = resolve
        document.head.appendChild(l)
      })
    },

    /* 5.x：localStorage 读写（带过期时间，单位天）
       注意：5.x 内联脚本写的是 { value, expiry }，4.x 写的是 { value, expire }，
       这里两种键名都写、都认，保证两套运行时读同一份数据不会互相失效。 */
    saveToLocal: {
      set: function (key, value, days) {
        try {
          const obj = { value: value }
          if (days) {
            obj.expire = Date.now() + days * 864e5
            obj.expiry = obj.expire
          }
          localStorage.setItem(key, JSON.stringify(obj))
        } catch (e) {}
      },
      get: function (key) {
        try {
          const raw = localStorage.getItem(key)
          if (!raw) return undefined
          const obj = JSON.parse(raw)
          const exp = obj && (obj.expire || obj.expiry)
          if (exp && Date.now() > exp) {
            localStorage.removeItem(key)
            return undefined
          }
          return obj && obj.value !== undefined ? obj.value : undefined
        } catch (e) {
          return undefined
        }
      },
      remove: function (key) {
        try { localStorage.removeItem(key) } catch (e) {}
      }
    },

    /* 5.x：pjax 之后给元素重新绑定事件 */
    addEventListenerPjax: function (selector, event, handler) {
      document.querySelectorAll(selector).forEach(function (el) {
        el.addEventListener(event, handler)
      })
    },

    /* 5.x：评论区切换（4.x 运行时没有这个入口，占位避免报错） */
    switchComments: function () {}
  }

  /* 1) 给「更早执行」的内联脚本兜底 */
  window.btf = Object.assign(window.btf || {}, shims)
  window.globalFn = globalFn

  /* 1.5) 4.x 的 main.js 用「裸全局函数名」调用主题切换：
         activateDarkMode() / activateLightMode() / saveToLocal.set()
         5.x 把它们收进了 btf 命名空间和内联脚本作用域，裸调用直接
         ReferenceError（表现就是点夜间模式报错、单双栏切换无效）。
         这里补一层同名全局代理，直到点击那一刻才决定走哪套实现。 */
  function applyThemeMode (mode) {
    const root = document.documentElement
    root.dataset.theme = mode
    root.setAttribute('data-theme', mode)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#0d0d0d' : '#ffffff')
  }

  if (typeof window.activateDarkMode !== 'function') {
    window.activateDarkMode = function () {
      if (window.btf && typeof btf.activateDarkMode === 'function' &&
          btf.activateDarkMode !== window.activateDarkMode) {
        return btf.activateDarkMode()
      }
      applyThemeMode('dark')
    }
  }

  if (typeof window.activateLightMode !== 'function') {
    window.activateLightMode = function () {
      if (window.btf && typeof btf.activateLightMode === 'function' &&
          btf.activateLightMode !== window.activateLightMode) {
        return btf.activateLightMode()
      }
      applyThemeMode('light')
    }
  }

  if (!window.saveToLocal || typeof window.saveToLocal.set !== 'function') {
    window.saveToLocal = shims.saveToLocal
  }

  /* 2) 如果真正的 btf（utils.js 里的 const 声明）已经就绪，把方法合并进去 */
  try {
    if (typeof btf !== 'undefined' && btf && btf !== window.btf) {
      Object.keys(shims).forEach(function (k) {
        if (typeof btf[k] !== 'function' || k === 'saveToLocal') btf[k] = shims[k]
      })
    }
  } catch (e) {}

  /* 3) 切页后统一跑一遍注册的回调（评论重载、Mermaid 重绘等） */
  if (!window.__btfCompatPjaxBound) {
    window.__btfCompatPjaxBound = true
    document.addEventListener('pjax:complete', function () {
      shims.runGlobalFn('pjaxComplete')
      shims.runGlobalFn('pjaxCompleteOnce')
      shims.removeGlobalFnEvent('pjaxCompleteOnce')
    })
  }
})()
