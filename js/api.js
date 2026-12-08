/* ==========================================================================
   js/api.js —— 数据访问层（唯一需要和后端对接的文件）
   --------------------------------------------------------------------------
   页面里永远不直接读 SEED，也不直接写 localStorage，只调 API.xxx()。
   这样队友接后端时，只要把 CONFIG.mode 改成 'http'，页面代码一行都不用动。

   三种模式：
     mode: 'mock'  —— 纯前端演示，读写 localStorage（默认）
     mode: 'http'  —— 请求真实后端，失败自动退回 mock 并提示
     mode: 'hybrid'—— 先请求后端，成功用后端；失败静默用 mock

   接口清单见 设计说明.md 第 6 节，路径与这里一一对应。
   ========================================================================== */

var CONFIG = {
  mode: 'mock',                                  /* ← 接后端时改成 'http' */
  baseUrl: 'http://localhost:5000/api',          /* ← 后端地址，见 server/agent_stub.py */
  timeout: 8000,
  token: null                                     /* 登录后由 auth.js 写入 */
};

/* ---------- 本地存储：模拟数据库 ---------- */

var Db = {
  KEY: 'yzr_db_v1',
  _cache: null,

  read: function () {
    if (this._cache) return this._cache;
    var raw = null;
    try { raw = window.localStorage.getItem(this.KEY); } catch (e) { raw = null; }
    if (raw) {
      try { this._cache = JSON.parse(raw); } catch (e) { this._cache = null; }
    }
    if (!this._cache) {
      this._cache = JSON.parse(JSON.stringify(SEED));
      this.write();
    } else if (this._cache.seedVersion !== SEED_VERSION) {
      /* 种子数据换版本（例如演示数据整体更换产地）时，自动重灌，避免读到旧数据 */
      if (window.console) console.info('[益智仁] 检测到种子数据版本变化，已重置演示数据');
      this._cache = JSON.parse(JSON.stringify(SEED));
      this.write();
    }
    return this._cache;
  },

  write: function () {
    try { window.localStorage.setItem(this.KEY, JSON.stringify(this._cache)); } catch (e) { /* 隐私模式忽略 */ }
  },

  reset: function () {
    this._cache = JSON.parse(JSON.stringify(SEED));
    this.write();
    return this._cache;
  }
};

/* ---------- 小工具 ---------- */

function delay(value, ms) {
  return new Promise(function (resolve) {
    window.setTimeout(function () { resolve(JSON.parse(JSON.stringify(value))); }, ms || 90);
  });
}

function nextId(prefix, list) {
  var max = 0;
  list.forEach(function (item) {
    var n = parseInt(String(item.id).replace(/\D/g, ''), 10);
    if (n > max) max = n;
  });
  return prefix + (max + 1);
}

function nowText() {
  var d = new Date();
  function p(n) { return n < 10 ? '0' + n : '' + n; }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
         ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

function orderNo() {
  var d = new Date();
  function p(n) { return n < 10 ? '0' + n : '' + n; }
  return 'YZ' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) +
         p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}

function sumAmount(items) {
  return items.reduce(function (s, it) { return s + Number(it.qty) * Number(it.price); }, 0);
}

/* ---------- mock 实现：按路径分发 ---------- */

function mock(method, path, body) {
  var d = Db.read();
  body = body || {};
  var q = (path.split('?')[1] || '');
  var params = {};
  q.split('&').forEach(function (kv) {
    if (!kv) return;
    var parts = kv.split('=');
    params[decodeURIComponent(parts[0])] = decodeURIComponent(parts[1] || '');
  });
  var p = path.split('?')[0];
  var seg = p.split('/').filter(Boolean);   /* ['orders','o3','status'] */
  var save = function () { Db.write(); };

  /* —— 认证 —— */
  if (p === '/auth/login' && method === 'POST') {
    var u = d.users.filter(function (x) { return x.account === body.account; })[0];
    if (!u || u.pwd !== body.pwd) return Promise.reject({ code: 401, message: '账号或密码不正确' });
    if (u.status === 'disabled') return Promise.reject({ code: 403, message: '该账号已被停用，请联系平台运营' });
    if (u.audit === 'pending') return Promise.reject({ code: 403, message: '入驻资质正在审核中，审核通过后即可登录' });
    if (u.audit === 'rejected') return Promise.reject({ code: 403, message: '入驻资质未通过审核，请修改后重新提交' });
    var safe = JSON.parse(JSON.stringify(u));
    delete safe.pwd;
    return delay({ token: 'mock-' + u.id, user: safe });
  }

  if (p === '/auth/register' && method === 'POST') {
    var exists = d.users.some(function (x) { return x.account === body.account; });
    if (exists) return Promise.reject({ code: 409, message: '该登录账号已被注册' });
    var newUser = {
      id: nextId('u', d.users),
      account: body.account,
      pwd: body.pwd || '123456',
      name: body.name,
      role: body.role,
      org: body.org || '',
      phone: body.phone || '',
      region: body.region || '',
      status: 'pending',
      audit: 'pending',
      createdAt: nowText(),
      qual: body.qual || {}
    };
    d.users.push(newUser);
    d.messages.push({
      id: nextId('m', d.messages), toRole: 'regulator', toUserId: null,
      title: '新的入驻申请', body: (body.org || body.name) + ' 提交了入驻资质，等待审核。',
      time: nowText(), read: false, type: 'audit'
    });
    save();
    return delay({ ok: true, userId: newUser.id, message: '提交成功，资质审核通常在 1 个工作日内完成' });
  }

  /* —— 账号管理 —— */
  if (p === '/users' && method === 'GET') {
    var list = d.users.map(function (x) { var c = JSON.parse(JSON.stringify(x)); delete c.pwd; return c; });
    if (params.status) list = list.filter(function (x) { return x.status === params.status; });
    if (params.audit) list = list.filter(function (x) { return x.audit === params.audit; });
    if (params.role) list = list.filter(function (x) { return x.role === params.role; });
    if (params.keyword) {
      var k = params.keyword.toLowerCase();
      list = list.filter(function (x) {
        return (x.name + x.org + x.account).toLowerCase().indexOf(k) >= 0;
      });
    }
    return delay(list);
  }

  if (seg[0] === 'users' && seg[2]) {
    var target = d.users.filter(function (x) { return x.id === seg[1]; })[0];
    if (!target) return Promise.reject({ code: 404, message: '账号不存在' });
    if (seg[2] === 'approve') {
      target.audit = 'approved'; target.status = 'active';
      d.messages.push({ id: nextId('m', d.messages), toRole: ROLE_SCOPE[target.role], toUserId: target.id,
        title: '入驻审核通过', body: '您的入驻资质已通过审核，可以开始使用了。', time: nowText(), read: false, type: 'audit' });
      d.logs.unshift({ id: nextId('l', d.logs), userId: 'u7', userName: '海南省农业农村厅监管处',
        action: '审核入驻资质', target: target.org || target.name, result: '通过', time: nowText(), ip: '10.20.3.11' });
      save();
      return delay({ ok: true });
    }
    if (seg[2] === 'reject') {
      target.audit = 'rejected'; target.status = 'pending'; target.rejectReason = body.reason || '资质材料不完整';
      d.logs.unshift({ id: nextId('l', d.logs), userId: 'u7', userName: '海南省农业农村厅监管处',
        action: '审核入驻资质', target: target.org || target.name, result: '驳回', time: nowText(), ip: '10.20.3.11' });
      save();
      return delay({ ok: true });
    }
    if (seg[2] === 'toggle') {
      target.status = target.status === 'disabled' ? 'active' : 'disabled';
      save();
      return delay({ ok: true, status: target.status });
    }
    if (method === 'PATCH') {
      Object.keys(body).forEach(function (k) { if (k !== 'pwd') target[k] = body[k]; });
      save();
      return delay({ ok: true, user: target });
    }
  }

  /* —— 货源 —— */
  if (p === '/goods' && method === 'GET') {
    var goods = d.goods.slice();
    if (params.category && params.category !== '全部') goods = goods.filter(function (x) { return x.category === params.category; });
    if (params.status) goods = goods.filter(function (x) { return x.status === params.status; });
    if (params.supplierId) goods = goods.filter(function (x) { return x.supplierId === params.supplierId; });
    if (params.keyword) {
      var gk = params.keyword.toLowerCase();
      goods = goods.filter(function (x) { return (x.name + x.origin + x.category).toLowerCase().indexOf(gk) >= 0; });
    }
    return delay(goods);
  }

  if (seg[0] === 'goods' && seg[1] && seg.length === 2 && method === 'GET') {
    var one = d.goods.filter(function (x) { return x.id === seg[1]; })[0];
    return one ? delay(one) : Promise.reject({ code: 404, message: '货源不存在' });
  }

  if (p === '/goods' && method === 'POST') {
    var ng = {
      id: nextId('g', d.goods), supplierId: body.supplierId || 'u6',
      name: body.name, category: body.category, spec: body.spec || '',
      origin: body.origin || '', grade: body.grade || '一级',
      price: Number(body.price) || 0, unit: body.unit || '斤',
      stock: Number(body.stock) || 0, minQty: Number(body.minQty) || 1,
      image: body.image || 'assets/images/yizhiren-ganguo.jpg', tag: body.tag || '',
      sales: 0, status: 'on', createdAt: nowText().slice(0, 10)
    };
    d.goods.unshift(ng);
    d.inventory.unshift({ id: nextId('inv', d.inventory), goodsId: ng.id, batch: 'B' + nowText().slice(0, 7).replace('-', '-'),
      qty: ng.stock, unit: ng.unit, inAt: nowText().slice(0, 10), expireAt: '', warehouse: '琼中湾岭一号仓', status: 'normal' });
    save();
    return delay({ ok: true, goods: ng });
  }

  if (seg[0] === 'goods' && seg[1] && seg[2] === 'toggle') {
    var tg = d.goods.filter(function (x) { return x.id === seg[1]; })[0];
    if (!tg) return Promise.reject({ code: 404, message: '货源不存在' });
    tg.status = tg.status === 'on' ? 'off' : 'on';
    save();
    return delay({ ok: true, status: tg.status });
  }

  if (seg[0] === 'goods' && seg[1] && seg[2] === 'adjust-stock') {
    var ag = d.goods.filter(function (x) { return x.id === seg[1]; })[0];
    if (!ag) return Promise.reject({ code: 404, message: '货源不存在' });
    var qty = Number(body.qty || 0);
    if (qty < 0 && ag.stock + qty < 0) return Promise.reject({ code: 400, message: '库存不足，无法出库' });
    ag.stock = Math.max(0, ag.stock + qty);

    if (qty > 0) {
      /* 入库：新增一条批次台账 */
      d.inventory.unshift({
        id: nextId('inv', d.inventory),
        goodsId: ag.id,
        batch: 'B' + nowText().slice(0, 10).replace(/-/g, '').slice(2) + '-' + String(d.inventory.length + 1).padStart(2, '0'),
        qty: qty, unit: ag.unit,
        inAt: nowText().slice(0, 10),
        expireAt: body.expireAt || '',
        warehouse: body.warehouse || '琼中湾岭一号仓',
        status: 'normal'
      });
    } else if (qty < 0) {
      /* 出库：按入库先后扣减批次 */
      var need = -qty;
      d.inventory.filter(function (i) { return i.goodsId === ag.id; })
        .sort(function (a, b) { return a.inAt < b.inAt ? -1 : 1; })
        .forEach(function (i) {
          if (need <= 0) return;
          var take = Math.min(need, i.qty);
          i.qty -= take;
          need -= take;
        });
      d.inventory = d.inventory.filter(function (i) { return i.qty > 0; });
    }
    save();
    return delay({ ok: true, stock: ag.stock });
  }

  if (seg[0] === 'goods' && seg[1] && method === 'PATCH') {
    var pg = d.goods.filter(function (x) { return x.id === seg[1]; })[0];
    if (!pg) return Promise.reject({ code: 404, message: '货源不存在' });
    Object.keys(body).forEach(function (k) { pg[k] = body[k]; });
    save();
    return delay({ ok: true, goods: pg });
  }

  /* —— 库存台账 —— */
  if (p === '/inventory' && method === 'GET') {
    var inv = d.inventory.slice();
    if (params.goodsId) inv = inv.filter(function (x) { return x.goodsId === params.goodsId; });
    if (params.status) inv = inv.filter(function (x) { return x.status === params.status; });
    inv = inv.map(function (x) {
      var g = d.goods.filter(function (y) { return y.id === x.goodsId; })[0] || {};
      return Object.assign({}, x, { goodsName: g.name, spec: g.spec, image: g.image });
    });
    return delay(inv);
  }

  /* —— 订单 —— */
  if (p === '/orders' && method === 'GET') {
    var orders = d.orders.slice();
    if (params.status) orders = orders.filter(function (x) { return x.status === params.status; });
    if (params.buyerId) orders = orders.filter(function (x) { return x.buyerId === params.buyerId; });
    if (params.supplierId) orders = orders.filter(function (x) { return x.supplierId === params.supplierId; });
    if (params.role === 'buyer') orders = orders.filter(function (x) { return true; });
    if (params.keyword) {
      var ok2 = params.keyword.toLowerCase();
      orders = orders.filter(function (x) { return (x.no + (x.address || '')).toLowerCase().indexOf(ok2) >= 0; });
    }
    orders = orders.map(function (x) {
      var buyer = d.users.filter(function (u) { return u.id === x.buyerId; })[0] || {};
      return Object.assign({}, x, { buyerName: buyer.name, buyerOrg: buyer.org, buyerRole: buyer.role });
    });
    orders.sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
    return delay(orders);
  }

  if (seg[0] === 'orders' && seg[1] && seg.length === 2 && method === 'GET') {
    var o = d.orders.filter(function (x) { return x.id === seg[1]; })[0];
    if (!o) return Promise.reject({ code: 404, message: '订单不存在' });
    var buyer = d.users.filter(function (u) { return u.id === o.buyerId; })[0] || {};
    var supplier = d.users.filter(function (u) { return u.id === o.supplierId; })[0] || {};
    var detail = Object.assign({}, o, { buyerName: buyer.name, buyerOrg: buyer.org, buyerPhone: buyer.phone, supplierName: supplier.name });
    detail.items = detail.items.map(function (it) {
      var g = d.goods.filter(function (y) { return y.id === it.goodsId; })[0] || {};
      return Object.assign({}, it, { image: g.image, spec: g.spec });
    });
    return delay(detail);
  }

  if (p === '/orders' && method === 'POST') {
    var items = body.items || [];
    if (!items.length) return Promise.reject({ code: 400, message: '订单至少需要一个商品' });
    var no = orderNo();
    var newOrder = {
      id: nextId('o', d.orders), no: no, buyerId: body.buyerId || 'u1', supplierId: body.supplierId || 'u6',
      items: items.map(function (it) {
        var g = d.goods.filter(function (y) { return y.id === it.goodsId; })[0] || {};
        return { goodsId: it.goodsId, name: g.name, qty: Number(it.qty), price: Number(g.price), unit: g.unit };
      }),
      amount: sumAmount(items.map(function (it) {
        var g = d.goods.filter(function (y) { return y.id === it.goodsId; })[0] || {};
        return { qty: it.qty, price: g.price };
      })),
      status: 'pending_confirm', createdAt: nowText(),
      address: body.address || '', remark: body.remark || '', paid: false, logistics: []
    };
    d.orders.unshift(newOrder);
    d.messages.unshift({
      id: nextId('m', d.messages), toRole: 'supplier', toUserId: null,
      title: '新订单待接单', body: '订单 ' + no + ' 已提交，金额 ¥' + newOrder.amount.toLocaleString() + '。',
      time: nowText(), read: false, type: 'order'
    });
    save();
    return delay({ ok: true, order: newOrder });
  }

  if (seg[0] === 'orders' && seg[1] && seg[2] === 'status') {
    var so = d.orders.filter(function (x) { return x.id === seg[1]; })[0];
    if (!so) return Promise.reject({ code: 404, message: '订单不存在' });
    so.status = body.status;
    if (body.note) so.logistics.push({ node: ORDER_STATUS[body.status].label, time: nowText(), desc: body.note });
    save();
    return delay({ ok: true, order: so });
  }

  if (seg[0] === 'orders' && seg[1] && seg[2] === 'reject') {
    var ro = d.orders.filter(function (x) { return x.id === seg[1]; })[0];
    if (!ro) return Promise.reject({ code: 404, message: '订单不存在' });
    ro.status = 'rejected'; ro.rejectReason = body.reason || '货源不足';
    save();
    return delay({ ok: true });
  }

  if (seg[0] === 'orders' && seg[1] && seg[2] === 'logistics' && method === 'POST') {
    var lo = d.orders.filter(function (x) { return x.id === seg[1]; })[0];
    if (!lo) return Promise.reject({ code: 404, message: '订单不存在' });
    lo.logistics.push({ node: body.node, time: nowText(), desc: body.desc || '' });
    if (body.status) lo.status = body.status;
    save();
    return delay({ ok: true, logistics: lo.logistics });
  }

  if (p === '/orders/batch' && method === 'POST') {
    var rows = body.rows || [];
    var made = [];
    rows.forEach(function (r) {
      var g = d.goods.filter(function (y) { return y.id === r.goodsId || y.name === r.goodsName; })[0];
      if (!g) return;
      var it = [{ goodsId: g.id, name: g.name, qty: Number(r.qty) || 1, price: g.price, unit: g.unit }];
      var bo = { id: nextId('o', d.orders.concat(made)), no: orderNo() + made.length, buyerId: body.buyerId || 'u4',
        supplierId: g.supplierId, items: it, amount: sumAmount(it), status: 'pending_confirm',
        createdAt: nowText(), address: r.address || body.address || '', remark: r.remark || '批量导入', paid: false, logistics: [] };
      d.orders.unshift(bo);
      made.push(bo);
    });
    d.messages.unshift({ id: nextId('m', d.messages), toRole: 'supplier', toUserId: null,
      title: '批量订货待接单', body: '收到 ' + made.length + ' 笔批量订单，请及时确认。', time: nowText(), read: false, type: 'order' });
    save();
    return delay({ ok: true, count: made.length, orders: made });
  }

  /* —— 溯源 —— */
  if (p === '/traces' && method === 'GET') {
    return delay(d.traces.map(function (t) {
      var g = d.goods.filter(function (y) { return y.id === t.goodsId; })[0] || {};
      var o = d.orders.filter(function (y) { return y.id === t.orderId; })[0] || {};
      return Object.assign({}, t, { goodsName: g.name, orderNo: o.no || null });
    }));
  }

  if (seg[0] === 'traces' && seg[1] && method === 'GET') {
    var code = decodeURIComponent(seg[1]);
    var tr = d.traces.filter(function (t) { return t.code === code; })[0];
    if (!tr) return Promise.reject({ code: 404, message: '查无此溯源码，请核对后重试' });
    var g = d.goods.filter(function (y) { return y.id === tr.goodsId; })[0] || {};
    var plot = d.plots.filter(function (y) { return y.id === tr.plotId; })[0] || {};
    var harvest = d.harvests.filter(function (y) { return y.id === tr.harvestId; })[0] || {};
    var coop = d.users.filter(function (y) { return y.id === tr.coopId; })[0] || {};
    return delay(Object.assign({}, tr, { goods: g, plot: plot, harvest: harvest, coopName: coop.name }));
  }

  if (p === '/traces' && method === 'POST') {
    var t = {
      id: nextId('tr', d.traces), code: body.code || ('YZ26A' + Math.floor(Math.random() * 900000 + 100000)),
      goodsId: body.goodsId, batch: body.batch, plotId: body.plotId || 'p1', harvestId: body.harvestId || 'h1',
      orderId: body.orderId || null, coopId: 'u6', createdAt: nowText().slice(0, 10), scanCount: 0,
      events: body.events || [{ time: nowText().slice(0, 10), title: '生成溯源码', desc: '批次 ' + body.batch + ' 溯源档案建立', type: 'trace' }]
    };
    d.traces.unshift(t);
    save();
    return delay({ ok: true, trace: t });
  }

  if (p === '/traces/report' && method === 'POST') {
    d.messages.unshift({ id: nextId('m', d.messages), toRole: 'regulator', toUserId: null,
      title: '假冒线索上报', body: '溯源码 ' + (body.code || '-') + ' 被举报：' + (body.reason || '疑似假冒'),
      time: nowText(), read: false, type: 'warning' });
    save();
    return delay({ ok: true, message: '线索已上报监管部门，会在 3 个工作日内核查' });
  }

  /* —— 生产档案 —— */
  if (p === '/plots' && method === 'GET') {
    var plots = d.plots.slice();
    if (params.farmerId) plots = plots.filter(function (x) { return x.farmerId === params.farmerId; });
    plots = plots.map(function (x) {
      var h = d.harvests.filter(function (y) { return y.plotId === x.id; });
      return Object.assign({}, x, { harvestCount: h.length, lastHarvest: h.length ? h[h.length - 1].date : '-' });
    });
    return delay(plots);
  }

  if (p === '/plots' && method === 'POST') {
    var np = Object.assign({ id: nextId('p', d.plots), farmerId: 'u5', coopId: 'u6', status: 'normal' }, body);
    d.plots.push(np);
    save();
    return delay({ ok: true, plot: np });
  }

  if (p === '/farming-logs' && method === 'GET') {
    var fl = d.farmingLogs.slice();
    if (params.plotId) fl = fl.filter(function (x) { return x.plotId === params.plotId; });
    fl.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return delay(fl.map(function (x) {
      var plot = d.plots.filter(function (y) { return y.id === x.plotId; })[0] || {};
      return Object.assign({}, x, { plotName: plot.name });
    }));
  }

  if (p === '/farming-logs' && method === 'POST') {
    var nf = { id: nextId('f', d.farmingLogs), plotId: body.plotId, date: body.date || nowText().slice(0, 10),
      type: body.type, desc: body.desc, operator: body.operator || '符明昌' };
    d.farmingLogs.push(nf);
    save();
    return delay({ ok: true, log: nf });
  }

  if (p === '/harvests' && method === 'GET') {
    var hv = d.harvests.slice();
    if (params.plotId) hv = hv.filter(function (x) { return x.plotId === params.plotId; });
    hv.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return delay(hv.map(function (x) {
      var plot = d.plots.filter(function (y) { return y.id === x.plotId; })[0] || {};
      return Object.assign({}, x, { plotName: plot.name, crop: plot.crop });
    }));
  }

  if (p === '/harvests' && method === 'POST') {
    var nh = Object.assign({ id: nextId('h', d.harvests) }, body);
    d.harvests.push(nh);
    save();
    return delay({ ok: true, harvest: nh });
  }

  /* —— 售后工单 —— */
  if (p === '/tickets' && method === 'GET') {
    var tk = d.tickets.slice();
    if (params.status) tk = tk.filter(function (x) { return x.status === params.status; });
    if (params.buyerId) tk = tk.filter(function (x) { return x.buyerId === params.buyerId; });
    tk.sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
    return delay(tk.map(function (x) {
      var buyer = d.users.filter(function (u) { return u.id === x.buyerId; })[0] || {};
      var order = d.orders.filter(function (u) { return u.id === x.orderId; })[0] || {};
      return Object.assign({}, x, { buyerName: buyer.name, orderNo: order.no });
    }));
  }

  if (p === '/tickets' && method === 'POST') {
    var nt = { id: nextId('t', d.tickets), orderId: body.orderId, buyerId: body.buyerId || 'u1',
      goodsId: body.goodsId || '', type: body.type || '质量问题', desc: body.desc,
      images: body.images || 0, status: 'open', createdAt: nowText(),
      deadline: body.deadline || nowText(), handler: '', resolution: '' };
    d.tickets.unshift(nt);
    d.messages.unshift({ id: nextId('m', d.messages), toRole: 'supplier', toUserId: null,
      title: '新售后工单', body: '订单 ' + (body.orderNo || '') + ' 提交了「' + nt.type + '」工单。',
      time: nowText(), read: false, type: 'ticket' });
    save();
    return delay({ ok: true, ticket: nt });
  }

  if (seg[0] === 'tickets' && seg[1] && seg[2] === 'handle') {
    var ht = d.tickets.filter(function (x) { return x.id === seg[1]; })[0];
    if (!ht) return Promise.reject({ code: 404, message: '工单不存在' });
    ht.status = body.action === 'resolve' ? 'resolved' : (body.action === 'reject' ? 'rejected' : 'processing');
    ht.resolution = body.note || '';
    ht.handler = body.handler || '海南益智产销联合社';
    save();
    return delay({ ok: true, ticket: ht });
  }

  /* —— 智能体（AI 助手）：本地规则回答，断网也能演示 —— */
  if (p === '/agent/chat' && method === 'POST') {
    var ctx = body.context || {};
    var qtext = String(body.question || '');
    var roleName = { buyer_individual: '个人买家', buyer_small: '小规模商家',
      buyer_dealer: '大规模经销商', buyer_large: '大规模经销商',
      buyer_group: '公司团购客户', farmer: '农户', coop: '农业合作社',
      regulator: '产业监管管理员', admin: '平台超级管理员' }[ctx.role] || '当前用户';
    var answer = '';

    /* 超级管理员专属：账号、日志、入驻审核（放在最前，避免被「异常」「用户」等泛词抢走） */
    if (ctx.role === 'admin' && /账号|用户|冻结|停用|启用/.test(qtext)) {
      var disabled = d.users.filter(function (x) { return x.status === 'disabled'; });
      var pendingU = d.users.filter(function (x) { return x.audit === 'pending'; });
      answer = '平台当前共 ' + d.users.length + ' 个账号：正常 ' +
        d.users.filter(function (x) { return x.status !== 'disabled'; }).length + ' 个，已冻结 ' + disabled.length +
        ' 个' + (disabled.length ? '（' + disabled.map(function (x) { return x.account + ' ' + x.org; }).join('、') + '）' : '') +
        '；待审核入驻 ' + pendingU.length + ' 个' +
        (pendingU.length ? '（' + pendingU.map(function (x) { return x.org; }).join('、') + '）' : '') + '。';
      /* 种子里没有真实 disabled 账号时，用日志里的冻结记录补一句，避免和操作日志对不上 */
      if (!disabled.length) {
        var froze = d.logs.filter(function (x) { return /冻结|停用/.test(x.action); });
        if (froze.length) {
          answer += '操作日志里另有 ' + froze.length + ' 条冻结记录，最近一条：' +
            froze[froze.length - 1].time + ' ' + froze[froze.length - 1].userName + ' ' +
            froze[froze.length - 1].action + '（' + froze[froze.length - 1].target + '）。';
        }
      }
    } else if (ctx.role === 'admin' && /日志|操作记录|审计|谁改|改动/.test(qtext)) {
      var latest = d.logs.slice(-3).reverse();
      answer = '最近的操作记录有：' + latest.map(function (x) {
        return x.time + ' ' + x.userName + ' ' + x.action + '（' + x.target + '，' + x.result + '）';
      }).join('；') + '。共 ' + d.logs.length + ' 条，可在「操作日志」页按时间筛选。';
    } else if (ctx.role === 'admin' && /审核|入驻|资质|待办/.test(qtext)) {
      var pa = d.users.filter(function (x) { return x.audit === 'pending'; });
      answer = '待审核入驻申请 ' + pa.length + ' 份' +
        (pa.length ? '：' + pa.map(function (x) { return x.org + '（' + x.account + '）'; }).join('、') : '') +
        '。审核通过后对方即可登录，驳回需填写理由。';
    } else if (/订单|到哪|物流|发货|运输/.test(qtext)) {
      var o = ctx.orderId ? d.orders.filter(function (x) { return x.id === ctx.orderId || x.no === ctx.orderId; })[0] : null;
      o = o || d.orders.filter(function (x) { return x.status === 'in_transit'; })[0] || d.orders[0];
      var lastN = (o.logistics && o.logistics[o.logistics.length - 1]) || {};
      answer = '订单 ' + o.no + ' 当前状态是「' + ((ORDER_STATUS[o.status] || {}).label || o.status) + '」，' +
        '最新节点：' + (lastN.node || '-') + ' ' + (lastN.desc || '') + '。收货地址：' + (o.address || '-') + '。';
    } else if (/溯源码|溯源|扫码|批次/.test(qtext)) {
      var code = ctx.code || (d.traces[0] && d.traces[0].code);
      var t = d.traces.filter(function (x) { return x.code === code; })[0];
      if (t) {
        var g = d.goods.filter(function (y) { return y.id === t.goodsId; })[0] || {};
        var ob = d.orders.filter(function (y) { return y.id === t.orderId; })[0];
        answer = '溯源码 ' + t.code + ' 对应批次 ' + t.batch + '（' + (g.name || '-') + '），' +
          '已记录 ' + (t.events ? t.events.length : 0) + ' 个环节，累计被查询 ' + t.scanCount + ' 次，' +
          (ob ? '绑定订单 ' + ob.no + '。' : '尚未绑定订单。');
      } else {
        answer = '平台现有 ' + d.traces.length + ' 枚溯源码，其中 ' + d.traces.filter(function (x) { return x.orderId; }).length + ' 枚已绑定订单。';
      }
    } else if (/库存|临期|缺货/.test(qtext)) {
      var low = d.inventory.filter(function (x) { return x.status && x.status !== 'normal'; });
      answer = '当前共 ' + d.inventory.length + ' 条库存记录，' + low.length + ' 条处于预警或临期状态：' +
        (low.length ? low.map(function (x) {
          var gn = (d.goods.filter(function (y) { return y.id === x.goodsId; })[0] || {}).name || x.goodsId;
          return x.warehouse + '（' + gn + '，' + x.qty + x.unit + '）';
        }).join('、') : '无') + '。';
    } else if (/预警|异常|风险/.test(qtext)) {
      var risk = d.traces.filter(function (x) { return x.scanCount >= 5; });
      answer = '监管端当前有 ' + d.tickets.length + ' 张工单、' + risk.length + ' 条扫码异常线索，' +
        '其中溯源码 ' + (risk[0] ? risk[0].code : '-') + ' 短时间重复扫描最多，建议优先核查。';
    } else if (/我|角色|权限|能做什么/.test(qtext)) {
      answer = '你是' + roleName + '。在这个平台上你可以完成的工作以左侧菜单为准：' +
        '采购方侧重浏览货源、下单与跟踪；供应方侧重发布货源、接单出库与建档；监管方侧重审核、看板与预警；平台方侧重账号与日志。';
    } else {
      answer = '我可以结合平台数据回答：订单进度与物流节点、溯源码批次档案、库存预警、监管异常线索，也可以说明你当前角色的权限范围。试着问我「这一单到哪了」或「这个溯源码有什么记录」。';
    }
    return delay({ answer: answer, mock: true });
  }

  /* —— 在线客服：用户（采购方）与超级管理员双向对话 —— */
  if (!d.conversations) d.conversations = [];
  var stamp = function () {
    var now = new Date();
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) +
      ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
  };

  if (p === '/conversations' && method === 'GET') {
    return delay({ list: d.conversations });
  }

  if (p === '/conversations' && method === 'POST') {
    var me = body.user || {};
    var cv = d.conversations.filter(function (x) { return x.userId === me.id; })[0];
    if (cv) return delay({ conversation: cv });
    cv = {
      id: nextId('cv', d.conversations), userId: me.id, userName: me.name || '未命名用户',
      org: me.org || '', userRole: me.role || 'buyer_individual',
      topic: body.topic || '在线咨询', status: 'open', updatedAt: stamp(),
      unreadAdmin: 0, unreadUser: 0, msgs: []
    };
    d.conversations.unshift(cv);
    save();
    return delay({ conversation: cv });
  }

  if (seg[0] === 'conversations' && seg.length === 2 && method === 'GET') {
    var one = d.conversations.filter(function (x) { return x.id === seg[1]; })[0];
    return one ? delay(one) : Promise.reject({ code: 404, message: '会话不存在' });
  }

  /* 撤回：只能撤自己发的、且 2 分钟内（微信同级规则） */
  if (seg[0] === 'conversations' && seg[2] === 'messages' && seg[4] === 'recall' && method === 'POST') {
    var cvc = d.conversations.filter(function (x) { return x.id === seg[1]; })[0];
    if (!cvc) return Promise.reject({ code: 404, message: '会话不存在' });
    var msg = (cvc.msgs || []).filter(function (x) { return x.id === seg[3]; })[0];
    if (!msg) return Promise.reject({ code: 404, message: '消息不存在' });
    if (msg.recalled) return Promise.reject({ code: 400, message: '这条消息已经撤回了' });
    var by = body.by === 'admin' ? 'admin' : 'user';
    if (msg.from !== by) return Promise.reject({ code: 403, message: '只能撤回自己发送的消息' });
    if (!msg.ts || (Date.now() - msg.ts) > 120000) {
      return Promise.reject({ code: 400, message: '超过 2 分钟，无法撤回' });
    }
    msg.recalled = true;
    msg.text = '';
    msg.recallTime = stamp();
    save();
    return delay({ conversation: cvc });
  }

  if (seg[0] === 'conversations' && seg[2] === 'messages' && seg.length === 3 && method === 'POST') {
    var target = d.conversations.filter(function (x) { return x.id === seg[1]; })[0];
    if (!target) return Promise.reject({ code: 404, message: '会话不存在' });
    var text = String(body.text || '').trim();
    if (!text) return Promise.reject({ code: 400, message: '消息不能为空' });
    var from = body.from === 'admin' ? 'admin' : 'user';
    var time = stamp();
    target.msgs = target.msgs || [];
    target.msgs.push({ id: nextId('cm', target.msgs), from: from, text: text.slice(0, 500), time: time, ts: Date.now() });
    target.updatedAt = time;
    target.status = 'open';
    if (from === 'user') target.unreadAdmin = (target.unreadAdmin || 0) + 1;
    else target.unreadUser = (target.unreadUser || 0) + 1;
    /* 同时给对方发一条站内通知，消息中心能看到 */
    d.messages.unshift({
      id: nextId('m', d.messages),
      toRole: from === 'user' ? 'admin' : 'buyer',
      toUserId: from === 'user' ? null : target.userId,
      title: from === 'user' ? ('新客服消息：' + target.userName) : '平台客服回复',
      body: text.slice(0, 60),
      time: time, read: false
    });
    save();
    return delay({ conversation: target });
  }

  if (seg[0] === 'conversations' && seg[2] === 'read' && method === 'POST') {
    var cvr = d.conversations.filter(function (x) { return x.id === seg[1]; })[0];
    if (!cvr) return Promise.reject({ code: 404, message: '会话不存在' });
    if (body.who === 'admin') cvr.unreadAdmin = 0; else cvr.unreadUser = 0;
    save();
    return delay({ ok: true });
  }

  /* —— 统计 —— */
  if (p === '/stats/dashboard' && method === 'GET') {
    var allOrders = d.orders.filter(function (x) { return x.status !== 'rejected' && x.status !== 'cancelled'; });
    var totalSales = allOrders.reduce(function (s, x) { return s + x.amount; }, 0);
    var byCategory = {};
    allOrders.forEach(function (o) {
      o.items.forEach(function (it) {
        var g = d.goods.filter(function (y) { return y.id === it.goodsId; })[0] || {};
        var c = g.category || '其他';
        byCategory[c] = (byCategory[c] || 0) + it.qty * it.price;
      });
    });
    var byStatus = {};
    d.orders.forEach(function (o) { byStatus[o.status] = (byStatus[o.status] || 0) + 1; });
    return delay({
      totalSales: totalSales,
      orderCount: d.orders.length,
      goodsCount: d.goods.filter(function (x) { return x.status === 'on'; }).length,
      stockTotal: d.goods.reduce(function (s, x) { return s + x.stock; }, 0),
      pendingAudit: d.users.filter(function (x) { return x.audit === 'pending'; }).length,
      openTickets: d.tickets.filter(function (x) { return x.status === 'open' || x.status === 'processing' || x.status === 'overdue'; }).length,
      byCategory: byCategory,
      byStatus: byStatus,
      trend: [
        { label: '11-11', value: 3200 }, { label: '11-12', value: 25600 }, { label: '11-13', value: 10560 },
        { label: '11-14', value: 52000 }, { label: '11-15', value: 84000 }, { label: '11-16', value: 14200 },
        { label: '11-17', value: 36040 }
      ],
      topGoods: d.goods.slice().sort(function (a, b) { return b.sales - a.sales; }).slice(0, 5)
        .map(function (g) { return { name: g.name, sales: g.sales, amount: g.sales * g.price, image: g.image }; }),
      flow: [
        { from: '琼中 湾岭', to: '海口 琼山', amount: 25600 },
        { from: '琼中 湾岭', to: '海口 美兰', amount: 84000 },
        { from: '琼中 红毛', to: '海口 美兰', amount: 52000 },
        { from: '琼中 湾岭', to: '海口 琼山', amount: 34000 },
        { from: '琼中 湾岭', to: '海口 美兰', amount: 8600 }
      ],
      warnings: [
        { level: 'high', title: '溯源码异常扫描', desc: 'YZ26A1025003 两小时内扫描 5 次，跨 3 个市县，疑似窜货', time: '2026-11-16 20:15' },
        { level: 'high', title: '工单超时', desc: '工单 t3 已超时 26 小时未处理，涉及防潮包装破损', time: '2026-11-15 12:30' },
        { level: 'mid', title: '库存临期', desc: '批次 B2026-0512（益智仁一级干果 1200 斤）距到期 18 天', time: '2026-11-17 08:00' },
        { level: 'mid', title: '资质即将到期', desc: '琼中益智种植合作社 绿色食品认证 2026-12-31 到期', time: '2026-11-14 09:10' },
        { level: 'low', title: '价格异动', desc: '益智仁一级干果 7 日内均价上涨 8.4%，高于全省均值', time: '2026-11-13 15:40' }
      ]
    });
  }

  if (p === '/stats/flow' && method === 'GET') {
    return delay(d.orders.map(function (o) {
      var buyer = d.users.filter(function (u) { return u.id === o.buyerId; })[0] || {};
      return { orderNo: o.no, from: '琼中 湾岭', to: buyer.region || '未知', amount: o.amount, buyerName: buyer.name, buyerRole: buyer.role, status: o.status, time: o.createdAt };
    }));
  }

  /* —— 消息 —— */
  if (p === '/messages' && method === 'GET') {
    var msgs = d.messages.slice();
    if (params.role) msgs = msgs.filter(function (x) { return x.toRole === params.role || (params.scope && x.toRole === params.scope); });
    if (params.userId) msgs = msgs.filter(function (x) { return !x.toUserId || x.toUserId === params.userId; });
    msgs.sort(function (a, b) { return a.time < b.time ? 1 : -1; });
    return delay(msgs);
  }

  if (seg[0] === 'messages' && seg[1] && seg[2] === 'read') {
    var rm = d.messages.filter(function (x) { return x.id === seg[1]; })[0];
    if (rm) { rm.read = true; save(); }
    return delay({ ok: true });
  }

  if (p === '/messages/read-all' && method === 'POST') {
    d.messages.forEach(function (x) { if (x.toRole === body.role) x.read = true; });
    save();
    return delay({ ok: true });
  }

  /* —— 日志 —— */
  if (p === '/logs' && method === 'GET') {
    return delay(d.logs);
  }

  return Promise.reject({ code: 404, message: '接口未实现：' + method + ' ' + p });
}

/* ---------- http 实现 ---------- */

function http(method, path, body) {
  var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  var timer = window.setTimeout(function () { if (ctrl) ctrl.abort(); }, CONFIG.timeout);
  var headers = { 'Content-Type': 'application/json' };
  if (CONFIG.token) headers.Authorization = 'Bearer ' + CONFIG.token;

  return fetch(CONFIG.baseUrl + path, {
    method: method,
    headers: headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: ctrl ? ctrl.signal : undefined
  }).then(function (res) {
    window.clearTimeout(timer);
    if (!res.ok) throw { code: res.status, message: 'HTTP ' + res.status };
    return res.json();
  }).then(function (json) {
    /* 约定后端统一返回 { code:0, data:... } */
    return json && json.code === 0 ? json.data : json;
  });
}

/* ---------- 统一入口 ---------- */

function request(method, path, body) {
  if (CONFIG.mode === 'mock') return mock(method, path, body);
  if (CONFIG.mode === 'http') {
    return http(method, path, body).catch(function (err) {
      console.warn('[API] 后端不可用，已退回本地演示数据：', err);
      return mock(method, path, body);
    });
  }
  /* hybrid：后端优先，静默兜底 */
  return http(method, path, body).catch(function () { return mock(method, path, body); });
}

/* ---------- 对外接口（页面只用这些） ---------- */

var API = {

  /* 认证 */
  login: function (account, pwd) { return request('POST', '/auth/login', { account: account, pwd: pwd }); },
  register: function (payload) { return request('POST', '/auth/register', payload); },

  /* 账号与基础数据（监管员 / 超管） */
  listUsers: function (filter) {
    var q = [];
    if (filter) Object.keys(filter).forEach(function (k) { if (filter[k]) q.push(k + '=' + encodeURIComponent(filter[k])); });
    return request('GET', '/users' + (q.length ? '?' + q.join('&') : ''));
  },
  approveUser: function (id) { return request('POST', '/users/' + id + '/approve'); },
  rejectUser: function (id, reason) { return request('POST', '/users/' + id + '/reject', { reason: reason }); },
  toggleUser: function (id) { return request('POST', '/users/' + id + '/toggle'); },
  updateUser: function (id, patch) { return request('PATCH', '/users/' + id, patch); },

  /* 货源 */
  listGoods: function (filter) {
    var q = [];
    if (filter) Object.keys(filter).forEach(function (k) { if (filter[k]) q.push(k + '=' + encodeURIComponent(filter[k])); });
    return request('GET', '/goods' + (q.length ? '?' + q.join('&') : ''));
  },
  getGoods: function (id) { return request('GET', '/goods/' + id); },
  createGoods: function (payload) { return request('POST', '/goods', payload); },
  updateGoods: function (id, patch) { return request('PATCH', '/goods/' + id, patch); },
  toggleGoods: function (id) { return request('POST', '/goods/' + id + '/toggle'); },
  adjustStock: function (id, qty, extra) {
    var b = { qty: qty };
    if (extra) Object.keys(extra).forEach(function (k) { if (extra[k] !== undefined && extra[k] !== '') b[k] = extra[k]; });
    return request('POST', '/goods/' + id + '/adjust-stock', b);
  },

  /* 库存 */
  listInventory: function (filter) {
    var q = [];
    if (filter) Object.keys(filter).forEach(function (k) { if (filter[k]) q.push(k + '=' + encodeURIComponent(filter[k])); });
    return request('GET', '/inventory' + (q.length ? '?' + q.join('&') : ''));
  },

  /* 订单 */
  listOrders: function (filter) {
    var q = [];
    if (filter) Object.keys(filter).forEach(function (k) { if (filter[k]) q.push(k + '=' + encodeURIComponent(filter[k])); });
    return request('GET', '/orders' + (q.length ? '?' + q.join('&') : ''));
  },
  getOrder: function (id) { return request('GET', '/orders/' + id); },
  createOrder: function (payload) { return request('POST', '/orders', payload); },
  updateOrderStatus: function (id, status, note) { return request('POST', '/orders/' + id + '/status', { status: status, note: note }); },
  rejectOrder: function (id, reason) { return request('POST', '/orders/' + id + '/reject', { reason: reason }); },
  addLogistics: function (id, node, desc, status) { return request('POST', '/orders/' + id + '/logistics', { node: node, desc: desc, status: status }); },
  batchOrder: function (rows, buyerId, address) { return request('POST', '/orders/batch', { rows: rows, buyerId: buyerId, address: address }); },

  /* 智能体（AI 助手）—— 接后端时由 Flask 转发到大模型，前端不直连 */
  askAgent: function (question, context) {
    return request('POST', '/agent/chat', { question: question, context: context || {} });
  },

  /* 在线客服：用户与超级管理员的人工对话 */
  listConversations: function () { return request('GET', '/conversations'); },
  getConversation: function (id) { return request('GET', '/conversations/' + id); },
  startConversation: function (user, topic) { return request('POST', '/conversations', { user: user, topic: topic }); },
  sendChatMessage: function (id, from, text) { return request('POST', '/conversations/' + id + '/messages', { from: from, text: text }); },
  recallChatMessage: function (id, msgId, by) { return request('POST', '/conversations/' + id + '/messages/' + msgId + '/recall', { by: by }); },
  markChatRead: function (id, who) { return request('POST', '/conversations/' + id + '/read', { who: who }); },

  /* 溯源 */
  listTraces: function () { return request('GET', '/traces'); },
  getTrace: function (code) { return request('GET', '/traces/' + encodeURIComponent(code)); },
  createTrace: function (payload) { return request('POST', '/traces', payload); },
  reportFake: function (payload) { return request('POST', '/traces/report', payload); },

  /* 生产档案 */
  listPlots: function (filter) {
    var q = [];
    if (filter) Object.keys(filter).forEach(function (k) { if (filter[k]) q.push(k + '=' + encodeURIComponent(filter[k])); });
    return request('GET', '/plots' + (q.length ? '?' + q.join('&') : ''));
  },
  createPlot: function (payload) { return request('POST', '/plots', payload); },
  listFarmingLogs: function (plotId) { return request('GET', '/farming-logs' + (plotId ? '?plotId=' + plotId : '')); },
  createFarmingLog: function (payload) { return request('POST', '/farming-logs', payload); },
  listHarvests: function (plotId) { return request('GET', '/harvests' + (plotId ? '?plotId=' + plotId : '')); },
  createHarvest: function (payload) { return request('POST', '/harvests', payload); },

  /* 售后工单 */
  listTickets: function (filter) {
    var q = [];
    if (filter) Object.keys(filter).forEach(function (k) { if (filter[k]) q.push(k + '=' + encodeURIComponent(filter[k])); });
    return request('GET', '/tickets' + (q.length ? '?' + q.join('&') : ''));
  },
  createTicket: function (payload) { return request('POST', '/tickets', payload); },
  handleTicket: function (id, action, note, handler) { return request('POST', '/tickets/' + id + '/handle', { action: action, note: note, handler: handler }); },

  /* 统计 */
  dashboard: function () { return request('GET', '/stats/dashboard'); },
  flowStats: function () { return request('GET', '/stats/flow'); },

  /* 消息 */
  listMessages: function (role) { return request('GET', '/messages' + (role ? '?role=' + role : '')); },
  readMessage: function (id) { return request('POST', '/messages/' + id + '/read'); },
  readAllMessages: function (role) { return request('POST', '/messages/read-all', { role: role }); },

  /* 日志 */
  listLogs: function () { return request('GET', '/logs'); },

  /* 演示数据重置（答辩前恢复初始状态） */
  resetDemo: function () { Db.reset(); return Promise.resolve({ ok: true }); }
};

window.CONFIG = CONFIG;
window.API = API;
window.ORDER_STATUS = ORDER_STATUS;

/* 页面一加载就校验种子版本：换过演示数据时自动重灌，用户无需手动清缓存 */
try { Db.read(); } catch (e) { /* localStorage 不可用时忽略 */ }
