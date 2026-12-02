/* ==========================================================================
   js/ui.js —— 界面工具与公共组件
   --------------------------------------------------------------------------
   全站共用：图标、转义、金额、状态标签、表格、弹窗、提示、侧栏顶栏。
   页面里只调 UI.xxx()，不自己拼装外壳，保证 32 个页面长得一模一样。

   典型页面开头：
     <script src="../js/sprite.js"></script>
     <script src="../js/data.js"></script>
     <script src="../js/api.js"></script>
     <script src="../js/auth.js"></script>
     <script src="../js/ui.js"></script>
     <script>
       var me = UI.start({ scope:'buyer', active:'customer/order-list.html',
                           title:'我的订单', sub:'共 7 笔' });
       if (!me) throw new Error('未登录');   // 已被守卫跳走
     </script>
   ========================================================================== */

var UI = {

  /* ---------- 图标 ---------- */

  mountSprite: function () {
    if (document.getElementById('svg-sprite')) return;
    var box = document.createElement('div');
    box.id = 'svg-sprite';
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg">' + SPRITE_SYMBOLS + '</svg>';
    document.body.insertBefore(box, document.body.firstChild);
  },

  icon: function (name, cls) {
    return '<svg class="icon ' + (cls || 'i18') + '" aria-hidden="true"><use href="#i-' +
           name + '"></use></svg>';
  },

  /* ---------- 基础工具 ---------- */

  esc: function (v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },

  money: function (n) {
    var v = Number(n) || 0;
    return v.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  },

  date: function (s) {
    return String(s || '').slice(0, 10);
  },

  param: function (key, fallback) {
    var m = window.location.search.match(new RegExp('[?&]' + key + '=([^&]*)'));
    return m ? decodeURIComponent(m[1]) : (fallback || '');
  },

  qs: function (sel, root) { return (root || document).querySelector(sel); },
  qsa: function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); },

  on: function (root, type, selector, handler) {
    root.addEventListener(type, function (e) {
      var t = e.target.closest(selector);
      if (t && root.contains(t)) handler.call(t, e, t);
    });
  },

  debounce: function (fn, wait) {
    var timer = null;
    return function () {
      var args = arguments, self = this;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { fn.apply(self, args); }, wait || 200);
    };
  },

  /* 数组分组求和 */
  sum: function (list, fn) {
    return list.reduce(function (s, x) { return s + Number(fn(x) || 0); }, 0);
  },

  /* ---------- 状态标签 ---------- */

  statusBadge: function (map, key) {
    var m = map[key] || { label: key, tone: 'muted' };
    return '<span class="badge badge-' + m.tone + '">' + m.label + '</span>';
  },

  badge: function (text, tone) {
    return '<span class="badge badge-' + (tone || 'muted') + '">' + UI.esc(text) + '</span>';
  },

  /* ---------- 表格 ---------- */

  /**
   * UI.table({
   *   head: ['订单号', {text:'金额', align:'right'}],
   *   rows: [['<a>..</a>', '<span>..</span>']],   // 每个单元格是 HTML 字符串
   *   empty: '暂无订单',
   *   foot: '<div class="pager">…</div>'          // 可选
   * })
   */
  table: function (opt) {
    var head = (opt.head || []).map(function (h) {
      var item = typeof h === 'string' ? { text: h } : h;
      return '<th' + (item.align ? ' class="' + (item.align === 'right' ? 'num' : '') + '"' : '') +
             (item.width ? ' style="width:' + item.width + '"' : '') + '>' + item.text + '</th>';
    }).join('');

    var rows = (opt.rows || []).map(function (r) {
      var cells = r.map(function (c) {
        if (typeof c === 'object' && c) {
          return '<td class="' + (c.cls || '') + '">' + c.html + '</td>';
        }
        return '<td>' + c + '</td>';
      }).join('');
      return '<tr>' + cells + '</tr>';
    }).join('');

    var body = rows || ('<tr><td colspan="' + (opt.head || []).length + '">' +
      UI.empty(opt.empty || '暂无数据', opt.emptyIcon || 'package') + '</td></tr>');

    return '<div class="table-wrap"><table class="table"><thead><tr>' + head +
           '</tr></thead><tbody>' + body + '</tbody></table></div>' + (opt.foot || '');
  },

  empty: function (text, iconName) {
    return '<div class="empty">' + UI.icon(iconName || 'package', 'i24') +
           '<h3>' + UI.esc(text || '暂无数据') + '</h3>' +
           '<p>换个筛选条件试试</p></div>';
  },

  /* ---------- 提示 ---------- */

  toast: function (message, type) {
    var box = document.getElementById('ui-toast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ui-toast';
      box.className = 'toast';
      document.body.appendChild(box);
    }
    box.className = 'toast' + (type ? ' is-' + type : '');
    box.textContent = message;
    /* 强制重排，保证连点两次也能重新播放 */
    void box.offsetWidth;
    box.classList.add('is-show');
    window.clearTimeout(box._timer);
    box._timer = window.setTimeout(function () { box.classList.remove('is-show'); }, 2400);
  },

  /* ---------- 弹窗 ---------- */

  modal: function (opt) {
    var mask = document.createElement('div');
    mask.className = 'modal-mask';
    var size = opt.size === 'lg' ? ' modal-lg' : (opt.size === 'sm' ? ' modal-sm' : '');

    mask.innerHTML =
      '<div class="modal' + size + '" role="dialog" aria-modal="true">' +
        '<div class="modal-head">' +
          '<div><h3>' + (opt.title || '') + '</h3>' +
          (opt.sub ? '<p>' + opt.sub + '</p>' : '') + '</div>' +
          '<button class="modal-x" type="button" aria-label="关闭">' + UI.icon('x', 'i18') + '</button>' +
        '</div>' +
        '<div class="modal-body">' + (opt.body || '') + '</div>' +
        (opt.foot ? '<div class="modal-foot">' + opt.foot + '</div>' : '') +
      '</div>';

    document.body.appendChild(mask);
    document.body.classList.add('modal-open');

    function close() {
      if (mask.parentNode) mask.parentNode.removeChild(mask);
      if (!document.querySelector('.modal-mask')) document.body.classList.remove('modal-open');
      window.removeEventListener('keydown', onKey);
      if (typeof opt.onClose === 'function') opt.onClose();
    }
    function onKey(e) { if (e.key === 'Escape') close(); }

    mask.querySelector('.modal-x').addEventListener('click', close);
    mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
    window.addEventListener('keydown', onKey);

    return { el: mask, close: close, q: function (s) { return mask.querySelector(s); } };
  },

  /* 确认框，返回 Promise<boolean> */
  confirm: function (opt) {
    return new Promise(function (resolve) {
      var decided = false;
      var m = UI.modal({
        title: opt.title || '确认操作',
        sub: opt.sub || '',
        size: 'sm',
        body: '<p class="soft">' + (opt.text || '') + '</p>',
        foot: '<button class="btn btn-secondary" data-act="no">取消</button>' +
              '<button class="btn ' + (opt.danger ? 'btn-danger' : 'btn-primary') + '" data-act="yes">' +
              (opt.okText || '确定') + '</button>',
        onClose: function () { if (!decided) { decided = true; resolve(false); } }
      });
      m.el.querySelector('[data-act="no"]').addEventListener('click', function () {
        if (decided) return;
        decided = true; m.close(); resolve(false);
      });
      m.el.querySelector('[data-act="yes"]').addEventListener('click', function () {
        if (decided) return;
        decided = true; m.close(); resolve(true);
      });
    });
  },

  /* ---------- 页签 ---------- */

  bindTabs: function (root, onPick) {
    root.addEventListener('click', function (e) {
      var tab = e.target.closest('.tab');
      if (!tab || !root.contains(tab)) return;
      UI.qsa('.tab', root).forEach(function (t) { t.classList.remove('is-active'); });
      tab.classList.add('is-active');
      onPick(tab.getAttribute('data-key'), tab);
    });
  },

  /* ---------- 货源卡片（市场、工作台、详情推荐共用） ---------- */

  goodsCard: function (g, href) {
    var link = href || (BASE + 'customer/goods.html?open=' + g.id);
    return '<article class="p-card">' +
      '<a class="p-thumb-wrap" href="' + link + '">' +
        '<img class="p-thumb" src="' + BASE + g.image + '" alt="' + UI.esc(g.name) + '" loading="lazy">' +
        (g.tag ? '<span class="p-flag">' + UI.esc(g.tag) + '</span>' : '') +
      '</a>' +
      '<div class="p-body">' +
        '<a class="p-name" href="' + link + '">' + UI.esc(g.name) + '</a>' +
        '<div class="p-meta">' + UI.esc(g.origin) + ' · ' + UI.esc(g.grade) + '</div>' +
        '<div class="p-spec">' + UI.esc(g.spec) + '</div>' +
        '<div class="p-foot">' +
          '<div class="p-price">¥' + UI.money(g.price) + '<small>/' + UI.esc(g.unit) + '</small></div>' +
          '<div class="p-stock">库存 ' + UI.money(g.stock) + '</div>' +
        '</div>' +
      '</div>' +
    '</article>';
  },

  /* ---------- 图表（零依赖，纯 CSS 柱条） ---------- */

  /** UI.barChart([{label,value}], {unit, money}) */
  barChart: function (data, opt) {
    opt = opt || {};
    var max = data.reduce(function (m, d) { return Math.max(m, Number(d.value) || 0); }, 0) || 1;
    return '<div class="bars">' + data.map(function (d, i) {
      var h = Math.max(3, Math.round((Number(d.value) || 0) / max * 138));
      var txt = opt.money ? '¥' + UI.money(d.value) : UI.money(d.value) + (opt.unit || '');
      return '<div class="bar-col">' +
        '<div class="bar-val">' + txt + '</div>' +
        '<div class="bar-fill' + (i % 2 ? ' is-accent' : '') + '" style="height:' + h + 'px"></div>' +
        '<div class="bar-label">' + UI.esc(d.label) + '</div>' +
      '</div>';
    }).join('') + '</div>';
  },

  /** UI.progressList([{label,value,display}], {money}) */
  progressList: function (data, opt) {
    opt = opt || {};
    var max = data.reduce(function (m, d) { return Math.max(m, Number(d.value) || 0); }, 0) || 1;
    return data.map(function (d) {
      var pct = Math.max(2, Math.round(Number(d.value) / max * 100));
      var txt = d.display || (opt.money ? '¥' + UI.money(d.value) : UI.money(d.value));
      return '<div class="prog-row">' +
        '<div class="prog-name" title="' + UI.esc(d.label) + '">' + UI.esc(d.label) + '</div>' +
        '<div class="prog-track"><div class="prog-fill" style="width:' + pct + '%;background:' + (d.color || 'var(--primary)') + '"></div></div>' +
        '<div class="prog-val">' + txt + '</div>' +
      '</div>';
    }).join('');
  },

  /* ---------- 外壳：侧栏 + 顶栏 ---------- */

  shell: function (opt) {
    var user = Auth.user();
    if (!user) return null;
    var scope = opt.scope || Auth.scope(user);
    var nav = NAV[scope] || [];
    var unread = 0;

    /* 侧栏 */
    var side = document.getElementById('appSidebar');
    var navHtml = nav.map(function (group) {
      return '<div class="side-group-title">' + group.group + '</div>' +
        group.items.map(function (item) {
          var active = item.href === opt.active ? ' is-active' : '';
          return '<a class="side-link' + active + '" href="' + BASE + item.href + '"' +
                 (item.badge ? ' data-bell="1"' : '') + '>' +
                 UI.icon(item.icon, 'i18') + '<span>' + item.text + '</span>' +
                 (item.badge ? '<span class="side-link-badge" data-bell-count hidden>0</span>' : '') +
                 '</a>';
        }).join('');
    }).join('');

    side.innerHTML =
      '<a class="side-brand" href="' + BASE + 'index.html">' +
        '<span class="side-brand-mark">' + UI.icon('leaf', 'i18') + '</span>' +
        '<span class="side-brand-text"><strong>益智仁</strong><span>农产品供应链协同平台</span></span>' +
      '</a>' +
      '<nav class="side-nav">' + navHtml + '</nav>' +
      '<div class="side-foot">' +
        '<a class="side-link" href="' + BASE + 'index.html">' + UI.icon('arrow', 'i18') + '<span>返回平台门户</span></a>' +
        '<a class="side-link" href="#" data-act="logout">' + UI.icon('log-out', 'i18') + '<span>退出登录</span></a>' +
      '</div>';

    /* 顶栏 */
    var top = document.getElementById('topbar');
    var roleName = ROLE_LABEL[user.role] || user.role;
    top.innerHTML =
      '<button class="side-toggle" data-act="toggle-side" aria-label="菜单">' + UI.icon('menu', 'i18') + '</button>' +
      '<div><div class="topbar-title">' + (opt.title || '') + '</div>' +
      (opt.sub ? '<div class="topbar-sub">' + opt.sub + '</div>' : '') + '</div>' +
      '<div class="topbar-right">' +
        '<a class="topbar-icon-btn" href="' + BASE + 'message.html" title="消息通知" data-bell="1">' +
          UI.icon('bell', 'i18') + '<span class="dot-new" data-bell-dot hidden></span>' +
        '</a>' +
        '<button class="who" data-act="who" type="button">' +
          '<span class="avatar">' + UI.esc(String(user.name).slice(0, 1)) + '</span>' +
          '<span class="who-text"><strong>' + UI.esc(user.name) + '</strong><span>' + roleName + '</span></span>' +
          UI.icon('chevron-down', 'i16') +
        '</button>' +
      '</div>';

    /* 移动端抽屉 */
    var overlay = null;
    function closeDrawer() {
      side.classList.remove('is-open');
      if (overlay) { overlay.remove(); overlay = null; }
    }
    function openDrawer() {
      side.classList.add('is-open');
      overlay = document.createElement('div');
      overlay.className = 'side-overlay';
      overlay.addEventListener('click', closeDrawer);
      document.body.appendChild(overlay);
    }

    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-act]');
      if (!t || !t.getAttribute) return;
      var act = t.getAttribute('data-act');

      if (act === 'toggle-side') {
        side.classList.contains('is-open') ? closeDrawer() : openDrawer();
        return;
      }
      if (act === 'logout') {
        e.preventDefault();
        UI.confirm({ title: '退出登录', text: '退出后需要重新输入账号密码，确定退出吗？', okText: '退出', danger: true })
          .then(function (ok) { if (ok) Auth.logout(); });
        return;
      }
      if (act === 'who') {
        UI.modal({
          title: '当前账号',
          size: 'sm',
          body:
            '<div class="kv">' +
              '<div class="kv-item"><div class="kv-label">姓名 / 主体</div><div class="kv-value">' + UI.esc(user.name) + '</div></div>' +
              '<div class="kv-item"><div class="kv-label">角色</div><div class="kv-value">' + roleName + '</div></div>' +
              '<div class="kv-item"><div class="kv-label">所属单位</div><div class="kv-value is-soft">' + UI.esc(user.org || '-') + '</div></div>' +
              '<div class="kv-item"><div class="kv-label">登录账号</div><div class="kv-value is-soft mono">' + UI.esc(user.account) + '</div></div>' +
            '</div>' +
            '<p class="small muted mt-16">这是前端演示账号，数据保存在本机浏览器里。</p>',
          foot:
            '<button class="btn btn-ghost" data-act="reset">重置演示数据</button>' +
            '<a class="btn btn-secondary" href="' + BASE + 'index.html">返回门户</a>' +
            '<button class="btn btn-primary" data-act="logout-modal">退出登录</button>'
        }).el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-act]');
          if (!b) return;
          if (b.getAttribute('data-act') === 'reset') {
            API.resetDemo().then(function () {
              UI.toast('演示数据已恢复初始状态', 'success');
              window.setTimeout(function () { window.location.reload(); }, 900);
            });
          }
          if (b.getAttribute('data-act') === 'logout-modal') Auth.logout();
        });
        return;
      }
    });

    /* 未读消息角标 */
    API.listMessages(scope).then(function (list) {
      unread = list.filter(function (m) { return !m.read; }).length;
      if (!unread) return;
      UI.qsa('[data-bell-count]').forEach(function (el) {
        el.hidden = false;
        el.textContent = unread > 99 ? '99+' : unread;
      });
      UI.qsa('[data-bell-dot]').forEach(function (el) { el.hidden = false; });
    });

    /* 智能体入口：js/agent.js 提供，队友可单独接手改造 */
    if (window.Agent && window.Agent.mount) {
      try { window.Agent.mount(); } catch (e) { /* 助手异常不影响主流程 */ }
    }

    return user;
  },

  /* ---------- 页面启动：守卫 + 外壳 ---------- */

  start: function (opt) {
    UI.mountSprite();
    var user = Auth.require(opt.scope);
    if (!user) return null;
    if (opt.title) document.title = opt.title + ' · 益智仁';
    return UI.shell(opt);
  }
};

window.UI = UI;
