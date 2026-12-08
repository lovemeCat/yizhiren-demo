/* ==========================================================================
   js/auth.js —— 登录态、角色权限、导航菜单
   --------------------------------------------------------------------------
   纯前端模拟登录：账号密码校验走 api.js，登录成功后把用户信息写进
   localStorage，每个工作台页面开头调 Auth.require('buyer') 做守卫，
   没登录或角色不符就直接跳回登录页。

   三个多月后接真后端时，把 save()/clear() 换成后端下发的 token + 用户信息即可。
   ========================================================================== */

/* 当前脚本所在目录，用于在子目录页面里正确跳转（../ 或 空） */
var BASE = (function () {
  var s = document.currentScript;
  if (!s || !s.src) return '';
  return s.src.replace(/js\/auth\.js.*$/, '');
})();

var Auth = {
  KEY: 'yzr_session',
  _user: undefined,

  /* 读取会话 */
  user: function () {
    if (this._user !== undefined) return this._user;
    var raw = null;
    try { raw = window.localStorage.getItem(this.KEY); } catch (e) { raw = null; }
    if (!raw) { this._user = null; return null; }
    try { this._user = JSON.parse(raw); } catch (e) { this._user = null; }
    return this._user;
  },

  save: function (user) {
    this._user = user;
    try { window.localStorage.setItem(this.KEY, JSON.stringify(user)); } catch (e) {}
    CONFIG.token = 'mock-' + user.id;
  },

  clear: function () {
    this._user = null;
    try { window.localStorage.removeItem(this.KEY); } catch (e) {}
    CONFIG.token = null;
  },

  /* 登录：返回 Promise，失败时 reject */
  login: function (account, pwd) {
    var self = this;
    return API.login(account, pwd).then(function (res) {
      self.save(res.user);
      return res.user;
    });
  },

  /* 角色归属：buyer / supplier / regulator / admin */
  scope: function (user) {
    user = user || this.user();
    return user ? ROLE_SCOPE[user.role] : null;
  },

  home: function (user) {
    user = user || this.user();
    if (!user) return BASE + 'login.html';
    var s = ROLE_SCOPE[user.role];
    if (s === 'buyer') return BASE + 'customer/index.html';
    if (s === 'supplier') return BASE + 'supplier/index.html';
    if (s === 'regulator') return BASE + 'regulator/dashboard.html';
    return BASE + 'admin/accounts.html';
  },

  /* 页面守卫：返回 user，不合格就跳走 */
  require: function (scope) {
    var u = this.user();
    if (!u) {
      window.location.replace(BASE + 'login.html');
      return null;
    }
    if (scope && ROLE_SCOPE[u.role] !== scope) {
      window.location.replace(this.home(u));
      return null;
    }
    return u;
  },

  logout: function () {
    this.clear();
    window.location.href = BASE + 'login.html';
  }
};

/* ---------- 导航菜单（按角色生成，改菜单只改这里） ---------- */

var NAV = {
  buyer: [
    { group: '采购方工作台', items: [
      { icon: 'layout-dashboard', text: '工作台', href: 'customer/index.html' },
      { icon: 'store', text: '货源市场', href: 'customer/goods.html' },
      { icon: 'clipboard-list', text: '我的订单', href: 'customer/order-list.html' },
      { icon: 'truck', text: '物流跟踪', href: 'customer/logistics.html' },
      { icon: 'qr-code', text: '溯源查询', href: 'customer/trace.html' }
    ]},
    { group: '协作', items: [
      { icon: 'headset', text: '售后与工单', href: 'customer/aftersale.html' },
      { icon: 'mail', text: '在线客服', href: 'service.html' },
      { icon: 'package', text: '团购批量订货', href: 'customer/group-order.html' },
      { icon: 'bell', text: '消息通知', href: 'message.html', badge: true }
    ]}
  ],

  supplier: [
    { group: '供应方工作台', items: [
      { icon: 'layout-dashboard', text: '工作台', href: 'supplier/index.html' },
      { icon: 'package', text: '货源管理', href: 'supplier/goods.html' },
      { icon: 'warehouse', text: '库存台账', href: 'supplier/inventory.html' },
      { icon: 'clipboard-list', text: '订单处理', href: 'supplier/orders.html' },
      { icon: 'truck', text: '出库与物流', href: 'supplier/outbound.html' }
    ]},
    { group: '生产与溯源', items: [
      { icon: 'sprout', text: '生产档案', href: 'supplier/production.html' },
      { icon: 'qr-code', text: '溯源码管理', href: 'supplier/trace-code.html' }
    ]},
    { group: '协作', items: [
      { icon: 'coins', text: '对账与统计', href: 'supplier/reconcile.html' },
      { icon: 'headset', text: '售后工单', href: 'supplier/tickets.html' },
      { icon: 'bell', text: '消息通知', href: 'message.html', badge: true }
    ]}
  ],

  regulator: [
    { group: '产业监管', items: [
      { icon: 'chart', text: '监管看板', href: 'regulator/dashboard.html' },
      { icon: 'badge', text: '入驻资质审核', href: 'regulator/audit.html' },
      { icon: 'qr-code', text: '溯源档案核查', href: 'regulator/trace-audit.html' },
      { icon: 'headset', text: '工单监控', href: 'regulator/tickets.html' },
      { icon: 'map', text: '销售流向分析', href: 'regulator/flow.html' },
      { icon: 'file-text', text: '监管报表导出', href: 'regulator/report.html' },
      { icon: 'alert-triangle', text: '异常预警', href: 'regulator/warning.html' }
    ]},
    { group: '协作', items: [
      { icon: 'bell', text: '消息通知', href: 'message.html', badge: true }
    ]}
  ],

  admin: [
    { group: '系统管理', items: [
      { icon: 'users', text: '账号与基础数据', href: 'admin/accounts.html' },
      { icon: 'file-text', text: '操作日志', href: 'admin/logs.html' }
    ]},
    { group: '客服', items: [
      { icon: 'mail', text: '在线客服', href: 'service.html' },
      { icon: 'bell', text: '消息通知', href: 'message.html', badge: true }
    ]}
  ]
};

window.Auth = Auth;
window.NAV = NAV;
window.BASE = BASE;
