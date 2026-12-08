/* ==========================================================================
   js/data.js —— 种子数据（模拟数据库）
   --------------------------------------------------------------------------
   这个文件相当于「后端数据库」的初始数据。前端所有页面都通过 js/api.js
   读写这里的数据，改动会存到浏览器 localStorage，刷新不丢。

   队友接后端时，这个文件可以整个删掉，把 api.js 里的 mock 分支换成真实请求。

   表结构说明见 设计说明.md 第 5 节。
   ========================================================================== */

/* 种子数据版本号：改动 SEED 内容后请同步改这个值，
   浏览器下次打开会自动用新种子覆盖旧 localStorage，无需手动清缓存。 */
var SEED_VERSION = 'yz-20261209a';

/* ---------- 全局字典：状态、角色、品类 ---------- */

var ROLE_LABEL = {
  buyer_individual: '个人买家',
  buyer_small: '小规模商家',
  buyer_large: '大规模经销商',
  buyer_group: '公司团购客户',
  farmer: '农户',
  coop: '农业合作社',
  regulator: '产业监管管理员',
  admin: '超级系统管理员'
};

/* 角色归属：buyer 全归采购方，farmer/coop 归供应方 */
var ROLE_SCOPE = {
  buyer_individual: 'buyer',
  buyer_small: 'buyer',
  buyer_large: 'buyer',
  buyer_group: 'buyer',
  farmer: 'supplier',
  coop: 'supplier',
  regulator: 'regulator',
  admin: 'admin'
};

/* 订单状态机（顺序即流转顺序） */
var ORDER_STATUS = {
  pending_confirm: { label: '待确认', tone: 'warn' },
  confirmed: { label: '已确认', tone: 'info' },
  preparing: { label: '备货中', tone: 'info' },
  shipped: { label: '已出库', tone: 'info' },
  in_transit: { label: '运输中', tone: 'warn' },
  received: { label: '已签收', tone: 'success' },
  completed: { label: '已完成', tone: 'success' },
  rejected: { label: '已拒单', tone: 'danger' },
  cancelled: { label: '已取消', tone: 'muted' }
};
var ORDER_FLOW = ['pending_confirm', 'confirmed', 'preparing', 'shipped', 'in_transit', 'received', 'completed'];

/* 售后工单状态 */
var TICKET_STATUS = {
  open: { label: '待受理', tone: 'warn' },
  processing: { label: '处理中', tone: 'info' },
  resolved: { label: '已解决', tone: 'success' },
  rejected: { label: '已驳回', tone: 'muted' },
  overdue: { label: '已超时', tone: 'danger' }
};

/* 资质审核状态 */
var AUDIT_STATUS = {
  pending: { label: '待审核', tone: 'warn' },
  approved: { label: '已通过', tone: 'success' },
  rejected: { label: '已驳回', tone: 'danger' }
};

/* ---------- 种子数据 ---------- */

var SEED = {

  /* 账号：demo 账号密码统一 123456 */
  users: [
    { id: 'u1', account: 'buyer1', pwd: '123456', name: '陈晓雨', role: 'buyer_individual',
      org: '个人', phone: '13800001234', region: '海南省 海口市 龙华区',
      status: 'active', audit: 'approved', createdAt: '2026-09-02 10:12' },
    { id: 'u2', account: 'buyer2', pwd: '123456', name: '王海强', role: 'buyer_small',
      org: '海口南北农产品批发市场', phone: '13900002345', region: '海南省 海口市 琼山区',
      status: 'active', audit: 'approved', createdAt: '2026-08-14 09:30' },
    { id: 'u3', account: 'buyer3', pwd: '123456', name: '海南供销物流', role: 'buyer_large',
      org: '海南供销农产品物流有限公司', phone: '13700003456', region: '海南省 海口市 美兰区',
      status: 'active', audit: 'approved', createdAt: '2026-07-20 15:45' },
    { id: 'u4', account: 'buyer4', pwd: '123456', name: '海航物业工会', role: 'buyer_group',
      org: '海南航空控股股份有限公司工会', phone: '13600004567', region: '海南省 海口市 美兰区',
      status: 'active', audit: 'approved', createdAt: '2026-10-08 11:20' },
    { id: 'u5', account: 'farmer1', pwd: '123456', name: '符明昌', role: 'farmer',
      org: '琼中湾岭镇益智林下种植基地', phone: '13500005678', region: '海南省 琼中黎族苗族自治县',
      status: 'active', audit: 'approved', createdAt: '2026-06-11 08:05' },
    { id: 'u6', account: 'coop1', pwd: '123456', name: '海南益智产销联合社', role: 'coop',
      org: '海南益智产销专业合作社联合社', phone: '13400006789', region: '海南省 海口市 琼山区',
      status: 'active', audit: 'approved', createdAt: '2026-05-30 14:00' },
    { id: 'u7', account: 'gov1', pwd: '123456', name: '海南省农业农村厅监管处', role: 'regulator',
      org: '海南省农业农村厅 农产品质量安全监管处', phone: '13300007890', region: '海南省 海口市 美兰区',
      status: 'active', audit: 'approved', createdAt: '2026-04-01 09:00' },
    { id: 'u8', account: 'admin1', pwd: '123456', name: '平台运营中心', role: 'admin',
      org: '益智仁平台运营中心', phone: '13200008901', region: '海南省 海口市',
      status: 'active', audit: 'approved', createdAt: '2026-03-01 09:00' },

    /* 待审核的入驻申请（监管员来审） */
    { id: 'u9', account: 'coop2', pwd: '123456', name: '琼中益智种植合作社', role: 'coop',
      org: '琼中县湾岭镇益智种植专业合作社', phone: '13100009012', region: '海南省 琼中黎族苗族自治县',
      status: 'pending', audit: 'pending', createdAt: '2026-11-15 16:22',
      qual: { license: '营业执照 琼-91469027-2026', cert: '绿色食品认证 NO.2026-1182', scale: '林下套种 320 亩，年产益智干果 6.4 吨' } },
    { id: 'u10', account: 'buyer5', pwd: '123456', name: '鲜达商贸', role: 'buyer_small',
      org: '鲜达商贸有限公司', phone: '13100010123', region: '广东省 深圳市 宝安区',
      status: 'pending', audit: 'pending', createdAt: '2026-11-16 10:05',
      qual: { license: '营业执照 粤-91440300-2025', cert: '食品经营许可证 JY-2025-8842', scale: '月均采购 60 吨' } },
    { id: 'u11', account: 'farmer2', pwd: '123456', name: '林秀英', role: 'farmer',
      org: '琼中红毛镇益智家庭农场', phone: '13100011234', region: '海南省 琼中黎族苗族自治县',
      status: 'pending', audit: 'pending', createdAt: '2026-11-16 19:40',
      qual: { license: '家庭农场备案 琼-琼中-2026-0312', cert: '无公害农产品认证 NO.2026-0765', scale: '林下益智 86 亩' } }
  ],

  /* 货源（SKU） */
  goods: [
    { id: 'g1', supplierId: 'u6', name: '琼中益智仁·特级干果', category: '南药干果', spec: '干果整粒 / 颗粒饱满 / 含水率≤12%',
      origin: '海南 琼中 湾岭镇', grade: '特级', price: 32, unit: '斤', stock: 12000, minQty: 100,
      image: 'assets/images/yizhiren-ganguo.jpg', tag: '当季新货', sales: 8640, status: 'on', createdAt: '2026-11-01' },
    { id: 'g2', supplierId: 'u6', name: '琼中益智仁·一级干果', category: '南药干果', spec: '干果整粒 / 颗粒均匀 / 含水率≤12%',
      origin: '海南 琼中 湾岭镇', grade: '一级', price: 28, unit: '斤', stock: 26000, minQty: 200,
      image: 'assets/images/yizhiren-ganguo-texie.jpg', tag: '批发价', sales: 15230, status: 'on', createdAt: '2026-11-01' },
    { id: 'g3', supplierId: 'u6', name: '益智蜜饯·袋装', category: '深加工', spec: '250g / 袋',
      origin: '海南 琼中 湾岭镇', grade: '一级', price: 26, unit: '袋', stock: 8000, minQty: 100,
      image: 'assets/images/yizhi-mijian.jpg', tag: '蜜制', sales: 4120, status: 'on', createdAt: '2026-10-22' },
    { id: 'g4', supplierId: 'u6', name: '琼中益智酒·500ml', category: '益智酒', spec: '500ml / 瓶',
      origin: '海南 琼中 湾岭镇', grade: '特级', price: 128, unit: '瓶', stock: 120, minQty: 2,
      image: 'assets/images/yizhi-jiu.jpg', tag: '南药精酿', sales: 386, status: 'on', createdAt: '2026-04-08' },
    { id: 'g5', supplierId: 'u6', name: '琼中益智蜜', category: '益智蜜', spec: '500g / 瓶',
      origin: '海南 琼中 红毛镇', grade: '一级', price: 58, unit: '瓶', stock: 640, minQty: 10,
      image: 'assets/images/yizhi-mi.jpg', tag: '林下原蜜', sales: 1120, status: 'on', createdAt: '2026-09-15' },
    { id: 'g6', supplierId: 'u6', name: '益智仁粉·袋装', category: '深加工', spec: '500g / 袋',
      origin: '海南 琼中 湾岭镇', grade: '一级', price: 68, unit: '袋', stock: 900, minQty: 10,
      image: 'assets/images/yizhiren-fen.jpg', tag: '低温研磨', sales: 2780, status: 'on', createdAt: '2026-10-05' },
    { id: 'g7', supplierId: 'u6', name: '益智仁茶·袋泡茶', category: '益智茶', spec: '20 包 / 盒',
      origin: '海南 琼中 湾岭镇', grade: '一级', price: 48, unit: '盒', stock: 480, minQty: 12,
      image: 'assets/images/yizhiren-cha.jpg', tag: '药食同源', sales: 960, status: 'on', createdAt: '2026-08-20' },
    { id: 'g8', supplierId: 'u6', name: '益智滋补礼盒', category: '礼盒', spec: '4 件装 / 盒',
      origin: '海南 琼中 湾岭镇', grade: '一级', price: 88, unit: '盒', stock: 260, minQty: 5,
      image: 'assets/images/yizhi-lihe.jpg', tag: '团购优选', sales: 520, status: 'off', createdAt: '2026-09-01' },

    /* 农户自有货源（u5 符明昌，入库/上架都用这条打样） */
    { id: 'g9', supplierId: 'u5', name: '湾岭符家益智仁·林下直供', category: '南药干果', spec: '干果整粒 / 林下套种 / 含水率≤12%',
      origin: '海南 琼中 湾岭镇', grade: '一级', price: 26, unit: '斤', stock: 2600, minQty: 50,
      image: 'assets/images/yizhiren-ganguo-texie.jpg', tag: '农户直供', sales: 1180, status: 'on', createdAt: '2026-11-10' }
  ],

  /* 库存台账（按批次） */
  inventory: [
    { id: 'inv1', goodsId: 'g1', batch: 'B2026-0520', qty: 8000, unit: '斤', inAt: '2026-05-26', expireAt: '2026-12-20', warehouse: '琼中湾岭一号仓', status: 'normal' },
    { id: 'inv2', goodsId: 'g1', batch: 'B2026-0527', qty: 4000, unit: '斤', inAt: '2026-06-02', expireAt: '2026-12-28', warehouse: '琼中湾岭一号仓', status: 'normal' },
    { id: 'inv3', goodsId: 'g2', batch: 'B2026-0522', qty: 26000, unit: '斤', inAt: '2026-05-28', expireAt: '2027-01-10', warehouse: '琼中湾岭二号仓', status: 'normal' },
    { id: 'inv4', goodsId: 'g3', batch: 'B2026-1025', qty: 8000, unit: '袋', inAt: '2026-10-25', expireAt: '2026-12-15', warehouse: '琼中湾岭加工仓', status: 'normal' },
    { id: 'inv5', goodsId: 'g4', batch: 'B2026-0408', qty: 120, unit: '瓶', inAt: '2026-04-08', expireAt: '2027-04-08', warehouse: '琼中湾岭恒温仓', status: 'normal' },
    { id: 'inv6', goodsId: 'g5', batch: 'B2026-0915', qty: 640, unit: '瓶', inAt: '2026-09-15', expireAt: '2027-09-15', warehouse: '琼中红毛仓', status: 'normal' },
    { id: 'inv7', goodsId: 'g6', batch: 'B2026-1005', qty: 900, unit: '袋', inAt: '2026-10-05', expireAt: '2027-04-05', warehouse: '琼中湾岭加工仓', status: 'normal' },
    { id: 'inv8', goodsId: 'g7', batch: 'B2026-0820', qty: 480, unit: '盒', inAt: '2026-08-20', expireAt: '2027-08-20', warehouse: '琼中湾岭仓', status: 'normal' },
    { id: 'inv9', goodsId: 'g2', batch: 'B2026-0512', qty: 1200, unit: '斤', inAt: '2026-05-18', expireAt: '2026-12-05', warehouse: '琼中湾岭二号仓', status: 'warning' },
    { id: 'inv10', goodsId: 'g9', batch: 'B2026-0528', qty: 2600, unit: '斤', inAt: '2026-06-03', expireAt: '2027-01-05', warehouse: '琼中湾岭·符家林下仓', status: 'normal' }
  ],

  /* 订单 */
  orders: [
    { id: 'o1', no: 'YZ20261112001', buyerId: 'u2', supplierId: 'u6',
      items: [{ goodsId: 'g1', name: '琼中益智仁·特级干果', qty: 800, price: 32, unit: '斤' }],
      amount: 25600, status: 'completed', createdAt: '2026-11-12 09:14',
      address: '海南省 海口市 琼山区 南北农产品批发市场 3 号库', remark: '需分两车发', paid: true,
      logistics: [
        { node: '已出库', time: '2026-11-12 16:30', desc: '琼中湾岭一号仓 出库，装箱批次 B2026-0520' },
        { node: '运输中', time: '2026-11-12 19:05', desc: '琼中 → 海口 干线运输，车牌 琼A·8821F' },
        { node: '已签收', time: '2026-11-13 10:20', desc: '海口南北农产品批发市场 3 号库 签收' },
        { node: '已完成', time: '2026-11-13 10:22', desc: '订单完成，已生成对账记录' }
      ] },
    { id: 'o2', no: 'YZ20261115002', buyerId: 'u3', supplierId: 'u6',
      items: [{ goodsId: 'g2', name: '琼中益智仁·一级干果', qty: 3000, price: 28, unit: '斤' }],
      amount: 84000, status: 'in_transit', createdAt: '2026-11-15 14:02',
      address: '海南省 海口市 美兰区 供销物流园 1 号月台', remark: '防潮包装，车厢保持干燥通风', paid: true,
      logistics: [
        { node: '已出库', time: '2026-11-16 08:10', desc: '琼中湾岭二号仓 出库，装箱批次 B2026-0522' },
        { node: '运输中', time: '2026-11-16 12:40', desc: '琼中 → 海口 干线运输，车牌 琼A·6607A' }
      ] },
    { id: 'o3', no: 'YZ20261116003', buyerId: 'u4', supplierId: 'u6',
      items: [
        { goodsId: 'g4', name: '琼中益智酒·500ml', qty: 40, price: 128, unit: '瓶' },
        { goodsId: 'g5', name: '琼中益智蜜', qty: 60, price: 58, unit: '瓶' }
      ],
      amount: 8600, status: 'pending_confirm', createdAt: '2026-11-16 15:36',
      address: '海南省 海口市 美兰区 海航物业 职工之家', remark: '工会年终福利，需开专票', paid: false, logistics: [] },
    { id: 'o4', no: 'YZ20261110004', buyerId: 'u1', supplierId: 'u6',
      items: [{ goodsId: 'g1', name: '琼中益智仁·特级干果', qty: 100, price: 32, unit: '斤' }],
      amount: 3200, status: 'received', createdAt: '2026-11-10 20:11',
      address: '海南省 海口市 龙华区 滨海大道 12 号', remark: '', paid: true,
      logistics: [
        { node: '已出库', time: '2026-11-11 09:00', desc: '琼中湾岭一号仓 出库' },
        { node: '运输中', time: '2026-11-11 11:20', desc: '琼中 → 海口 同城配送' },
        { node: '已签收', time: '2026-11-11 16:40', desc: '本人签收' }
      ] },
    { id: 'o8', no: 'YZ20261116008', buyerId: 'u1', supplierId: 'u6',
      items: [{ goodsId: 'g2', name: '琼中益智仁·一级干果', qty: 200, price: 28, unit: '斤' }],
      amount: 5600, status: 'pending_confirm', createdAt: '2026-11-16 18:22',
      address: '海南省 海口市 龙华区 滨海大道 12 号', remark: '周末送到即可', paid: false, logistics: [] },
    { id: 'o9', no: 'YZ20261028009', buyerId: 'u1', supplierId: 'u6',
      items: [{ goodsId: 'g5', name: '琼中益智蜜', qty: 20, price: 58, unit: '瓶' }],
      amount: 1160, status: 'completed', createdAt: '2026-10-28 10:30',
      address: '海南省 海口市 龙华区 滨海大道 12 号', remark: '送人用，请包装结实', paid: true,
      logistics: [
        { node: '已出库', time: '2026-10-28 15:00', desc: '琼中红毛仓 出库' },
        { node: '运输中', time: '2026-10-29 08:20', desc: '琼中 → 海口 干线运输' },
        { node: '已签收', time: '2026-10-30 12:10', desc: '本人签收' },
        { node: '已完成', time: '2026-10-30 12:12', desc: '订单完成' }
      ] },
    { id: 'o10', no: 'YZ20261117010', buyerId: 'u1', supplierId: 'u6',
      items: [{ goodsId: 'g6', name: '益智仁粉·袋装', qty: 30, price: 68, unit: '袋' }],
      amount: 2040, status: 'in_transit', createdAt: '2026-11-17 09:05',
      address: '海南省 海口市 龙华区 滨海大道 12 号', remark: '', paid: true,
      logistics: [
        { node: '已出库', time: '2026-11-17 11:30', desc: '琼中湾岭加工仓 出库，装箱批次 B2026-1005' },
        { node: '运输中', time: '2026-11-17 14:10', desc: '琼中 → 海口 干线运输，车牌 琼A·3392G' }
      ] },
    { id: 'o5', no: 'YZ20261117005', buyerId: 'u2', supplierId: 'u6',
      items: [{ goodsId: 'g6', name: '益智仁粉·袋装', qty: 500, price: 68, unit: '袋' }],
      amount: 34000, status: 'preparing', createdAt: '2026-11-17 08:48',
      address: '海南省 海口市 琼山区 南北农产品批发市场 3 号库', remark: '月底前到货', paid: true, logistics: [] },
    { id: 'o6', no: 'YZ20261114006', buyerId: 'u3', supplierId: 'u6',
      items: [{ goodsId: 'g3', name: '益智蜜饯·袋装', qty: 2000, price: 26, unit: '袋' }],
      amount: 52000, status: 'shipped', createdAt: '2026-11-14 11:25',
      address: '海南省 海口市 美兰区 供销物流园 3 号月台', remark: '', paid: true,
      logistics: [{ node: '已出库', time: '2026-11-16 07:30', desc: '琼中湾岭加工仓 出库，装箱批次 B2026-1025' }] },
    { id: 'o7', no: 'YZ20261113007', buyerId: 'u4', supplierId: 'u6',
      items: [{ goodsId: 'g8', name: '益智滋补礼盒', qty: 120, price: 88, unit: '盒' }],
      amount: 10560, status: 'rejected', createdAt: '2026-11-13 10:05',
      address: '海南省 海口市 美兰区 海航物业 工会', remark: '需 11 月底前到货', paid: false, logistics: [],
      rejectReason: '该礼盒当前缺货，建议改选益智仁·特级干果' }
  ],

  /* 生产档案 - 林下益智地块 */
  plots: [
    { id: 'p1', farmerId: 'u5', coopId: 'u6', name: '湾岭镇 1 号林下益智地', crop: '益智仁', area: 68,
      location: '琼中县湾岭镇 鸭坡村 橡胶林下', variety: '海南益智', plantYear: 2016, trees: 2720, status: 'normal' },
    { id: 'p2', farmerId: 'u5', coopId: 'u6', name: '湾岭镇 2 号林下益智地', crop: '益智仁', area: 42,
      location: '琼中县湾岭镇 鸭坡村 橡胶林下', variety: '海南益智', plantYear: 2019, trees: 1680, status: 'normal' },
    { id: 'p3', farmerId: 'u5', coopId: 'u6', name: '湾岭镇 3 号林下益智地（示范园）', crop: '益智仁', area: 120,
      location: '琼中县红毛镇 黎凑村', variety: '海南益智', plantYear: 2014, trees: 4800, status: 'normal' }
  ],

  /* 农事操作记录 */
  farmingLogs: [
    { id: 'f1', plotId: 'p1', date: '2026-03-12', type: '施肥', desc: '春季催芽肥，有机肥 800kg / 亩，配合少量复合肥', operator: '符明昌' },
    { id: 'f2', plotId: 'p1', date: '2026-05-06', type: '病虫害防治', desc: '清理枯叶病株，喷施生物农药（苦参碱），未使用高毒农药', operator: '符明昌' },
    { id: 'f3', plotId: 'p1', date: '2026-07-18', type: '除草培土', desc: '林下除草松土，清理杂灌，保持林地通风透光', operator: '符明昌' },
    { id: 'f4', plotId: 'p2', date: '2026-04-02', type: '清园', desc: '清除枯枝落叶与病株，疏通林间排水沟', operator: '符明昌' },
    { id: 'f5', plotId: 'p3', date: '2026-09-20', type: '抚育管护', desc: '林下除草 1 次，清理倒伏植株，补种缺株 120 丛', operator: '符明昌' },
    { id: 'f6', plotId: 'p1', date: '2026-05-18', type: '采收前检测', desc: '果实饱满度抽检合格，农残快检合格，含水率抽检达标', operator: '联合社质检员 王海梅' }
  ],

  /* 采收与分级记录 */
  harvests: [
    { id: 'h1', plotId: 'p1', batch: 'B2026-0520', date: '2026-05-20', qty: 8000, unit: '斤',
      gradeRatio: '特级 62% / 一级 30% / 等外 8%', picker: '采收队 12 人', quality: '鲜果饱满，果穗完整，晾晒后出干果约 1600 斤' },
    { id: 'h2', plotId: 'p1', batch: 'B2026-0527', date: '2026-05-27', qty: 4000, unit: '斤',
      gradeRatio: '特级 58% / 一级 34% / 等外 8%', picker: '采收队 9 人', quality: '鲜果饱满，晾晒后出干果约 800 斤' },
    { id: 'h3', plotId: 'p2', batch: 'B2026-0522', date: '2026-05-22', qty: 8400, unit: '斤',
      gradeRatio: '特级 40% / 一级 52% / 等外 8%', picker: '采收队 18 人', quality: '鲜果饱满，晾晒后出干果约 1700 斤' }
  ],

  /* 溯源码 */
  traces: [
    { code: 'YZ26A0520001', goodsId: 'g1', batch: 'B2026-0520', plotId: 'p1', harvestId: 'h1',
      orderId: 'o1', coopId: 'u6', createdAt: '2026-11-12', scanCount: 37,
      events: [
        { time: '2026-03-12', title: '春季施肥', desc: '湾岭镇 1 号林下益智地，有机肥 800kg/亩', type: 'farming' },
        { time: '2026-05-06', title: '绿色防控', desc: '清理病株 + 生物农药，未使用高毒农药', type: 'farming' },
        { time: '2026-05-18', title: '采收前检测', desc: '果实饱满度抽检合格，农残快检合格', type: 'check' },
        { time: '2026-05-20', title: '采收晾晒', desc: '批次 B2026-0520，鲜果 8000 斤，晾晒出干果约 1600 斤', type: 'harvest' },
        { time: '2026-05-26', title: '干果入库', desc: '琼中湾岭一号仓，含水率 11.2% 合格', type: 'logistics' },
        { time: '2026-11-12', title: '装箱出库', desc: '琼中湾岭一号仓，绑定订单 YZ20261112001', type: 'logistics' },
        { time: '2026-11-13', title: '签收入库', desc: '海口南北农产品批发市场 3 号库', type: 'logistics' }
      ] },
    { code: 'YZ26A0522002', goodsId: 'g2', batch: 'B2026-0522', plotId: 'p2', harvestId: 'h3',
      orderId: 'o2', coopId: 'u6', createdAt: '2026-11-16', scanCount: 12,
      events: [
        { time: '2026-04-02', title: '清园', desc: '湾岭镇 2 号林下益智地', type: 'farming' },
        { time: '2026-05-22', title: '采收晾晒', desc: '批次 B2026-0522，一级干果占比 52%', type: 'harvest' },
        { time: '2026-11-16', title: '装箱出库', desc: '琼中湾岭二号仓，绑定订单 YZ20261115002', type: 'logistics' }
      ] },
    { code: 'YZ26A1025003', goodsId: 'g3', batch: 'B2026-1025', plotId: 'p1', harvestId: 'h1',
      orderId: 'o6', coopId: 'u6', createdAt: '2026-11-16', scanCount: 5,
      events: [
        { time: '2026-10-25', title: '入库', desc: '琼中湾岭加工仓，益智蜜饯', type: 'logistics' },
        { time: '2026-11-16', title: '出库', desc: '绑定订单 YZ20261114006', type: 'logistics' }
      ] },
    { code: 'YZ26A0820004', goodsId: 'g7', batch: 'B2026-0820', plotId: 'p3', harvestId: 'h1',
      orderId: null, coopId: 'u6', createdAt: '2026-08-20', scanCount: 3,
      events: [
        { time: '2026-08-20', title: '烘干分装', desc: '琼中湾岭加工车间，益智仁烘干后分装成袋泡茶', type: 'harvest' },
        { time: '2026-08-21', title: '入库', desc: '琼中湾岭仓', type: 'logistics' }
      ] }
  ],

  /* 售后工单 */
  tickets: [
    { id: 't1', orderId: 'o4', buyerId: 'u1', goodsId: 'g1', type: '质量问题',
      desc: '收到后有 6 斤干果受潮结块，疑似运输中淋雨', images: 2,
      status: 'resolved', createdAt: '2026-11-12 09:20', deadline: '2026-11-14 09:20',
      handler: '海南益智产销联合社', resolution: '核实为防潮包装破损，已补偿 8 斤同规格干果，客户接受' },
    { id: 't2', orderId: 'o1', buyerId: 'u2', goodsId: 'g1', type: '数量差异',
      desc: '实收 792 斤，与订单 800 斤差 8 斤', images: 1,
      status: 'processing', createdAt: '2026-11-13 14:05', deadline: '2026-11-15 14:05',
      handler: '海南益智产销联合社', resolution: '' },
    { id: 't3', orderId: 'o2', buyerId: 'u3', goodsId: 'g2', type: '质量问题',
      desc: '到货发现 2 箱防潮包装破损，要求补传装箱记录', images: 0,
      status: 'overdue', createdAt: '2026-11-12 10:30', deadline: '2026-11-14 10:30',
      handler: '海南益智产销联合社', resolution: '' },
    { id: 't4', orderId: 'o4', buyerId: 'u1', goodsId: 'g1', type: '售后咨询',
      desc: '想确认溯源码怎么扫，包装上的码扫不出来', images: 1,
      status: 'open', createdAt: '2026-11-16 21:10', deadline: '2026-11-18 21:10',
      handler: '', resolution: '' }
  ],

  /* 消息通知 */
  messages: [
    { id: 'm1', toRole: 'buyer', toUserId: null, title: '订单已出库', body: '订单 YZ20261115002 已从琼中湾岭二号仓出库，干线运输中。',
      time: '2026-11-16 12:40', read: false, type: 'order' },
    { id: 'm2', toRole: 'buyer', toUserId: null, title: '订单待确认', body: '您有 1 笔订单已提交，等待联合社确认库存与发货安排。',
      time: '2026-11-16 15:36', read: false, type: 'order' },
    { id: 'm3', toRole: 'supplier', toUserId: null, title: '新订单待接单', body: '海航物业工会 提交团购订单 YZ20261116003，金额 ¥8,600。',
      time: '2026-11-16 15:36', read: false, type: 'order' },
    { id: 'm4', toRole: 'supplier', toUserId: null, title: '售后工单超时预警', body: '工单 t3 已超过处理时限 24 小时，请尽快处理。',
      time: '2026-11-15 10:30', read: false, type: 'ticket' },
    { id: 'm5', toRole: 'regulator', toUserId: null, title: '入驻资质待审核', body: '琼中益智种植合作社 等 3 家主体提交了入驻资质，等待审核。',
      time: '2026-11-16 19:40', read: false, type: 'audit' },
    { id: 'm6', toRole: 'regulator', toUserId: null, title: '溯源码异常扫描', body: '溯源码 YZ26A1025003 在 2 小时内被扫描 5 次，分布 3 个市县。',
      time: '2026-11-16 20:15', read: true, type: 'warning' },
    { id: 'm7', toRole: 'admin', toUserId: null, title: '系统日检完成', body: '2026-11-16 数据备份完成，异常日志 2 条。',
      time: '2026-11-17 01:00', read: false, type: 'system' }
  ],

  /* 操作日志 */
  logs: [
    { id: 'l1', userId: 'u7', userName: '海南省农业农村厅监管处', action: '审核入驻资质', target: '海南益智产销联合社', result: '通过', time: '2026-11-02 10:20', ip: '10.20.3.11' },
    { id: 'l2', userId: 'u6', userName: '海南益智产销联合社', action: '生成溯源码', target: '批次 B2026-0520（200 枚）', result: '成功', time: '2026-11-12 09:05', ip: '10.20.8.42' },
    { id: 'l3', userId: 'u6', userName: '海南益智产销联合社', action: '出库确认', target: '订单 YZ20261112001', result: '成功', time: '2026-11-12 16:30', ip: '10.20.8.42' },
    { id: 'l4', userId: 'u8', userName: '平台运营中心', action: '冻结账号', target: 'buyer6（异常登录）', result: '成功', time: '2026-11-14 11:02', ip: '10.20.1.5' },
    { id: 'l5', userId: 'u7', userName: '海南省农业农村厅监管处', action: '导出监管报表', target: '2026 年 10 月产销月报', result: '成功', time: '2026-11-15 16:40', ip: '10.20.3.11' },
    { id: 'l6', userId: 'u6', userName: '海南益智产销联合社', action: '修改货源价格', target: 'g2 琼中益智仁·一级干果 26→28', result: '成功', time: '2026-11-16 08:08', ip: '10.20.8.42' }
  ],

  /* 在线客服：用户（采购方）与超级管理员（平台运营）之间的双向对话 */
  conversations: [
    {
      id: 'cv1', userId: 'u1', userName: '陈晓雨', org: '个人', userRole: 'buyer_individual',
      topic: '益智仁到货后发现两箱受潮，想申请售后',
      status: 'open', updatedAt: '2026-11-25 10:42',
      unreadAdmin: 1, unreadUser: 0,
      msgs: [
        { id: 'cm1', from: 'user', text: '你好，订单 YZ20261115002 昨天到货，有两箱益智仁干果受潮结块，怎么处理？', time: '2026-11-25 10:20' },
        { id: 'cm2', from: 'admin', text: '您好，我是益智仁平台客服。麻烦拍一下外箱和干果照片，我在售后工单里给您登记。', time: '2026-11-25 10:26' },
        { id: 'cm3', from: 'user', text: '好的，照片我上传到售后工单了，单号是 TK20261125003。', time: '2026-11-25 10:35' },
        { id: 'cm4', from: 'admin', text: '已收到，供应方确认后按 5% 比例赔付，今天内回复您。', time: '2026-11-25 10:42' }
      ]
    },
    {
      id: 'cv2', userId: 'u4', userName: '海航物业工会', org: '海南航空控股股份有限公司工会', userRole: 'buyer_group',
      topic: '团购 400 箱礼盒能否分三批发货',
      status: 'open', updatedAt: '2026-11-24 16:05',
      unreadAdmin: 0, unreadUser: 1,
      msgs: [
        { id: 'cm5', from: 'user', text: '我们团购的 400 箱益智滋补礼盒，能不能分三批发到美兰区三个点？', time: '2026-11-24 15:48' },
        { id: 'cm6', from: 'admin', text: '可以的。请把三个收货地址和各自箱数发我，我让供应方拆单，运费按实际趟次结算。', time: '2026-11-24 16:05' }
      ]
    }
  ]
};

/* 把版本号挂到 SEED 上，供 api.js 判断是否需要重灌种子 */
SEED.seedVersion = SEED_VERSION;
