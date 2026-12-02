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
var SEED_VERSION = 'yz-20261126c';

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
      org: '海口南北水果批发市场', phone: '13900002345', region: '海南省 海口市 琼山区',
      status: 'active', audit: 'approved', createdAt: '2026-08-14 09:30' },
    { id: 'u3', account: 'buyer3', pwd: '123456', name: '海南供销冷链', role: 'buyer_large',
      org: '海南供销农产品冷链物流有限公司', phone: '13700003456', region: '海南省 海口市 美兰区',
      status: 'active', audit: 'approved', createdAt: '2026-07-20 15:45' },
    { id: 'u4', account: 'buyer4', pwd: '123456', name: '海航物业工会', role: 'buyer_group',
      org: '海南航空控股股份有限公司工会', phone: '13600004567', region: '海南省 海口市 美兰区',
      status: 'active', audit: 'approved', createdAt: '2026-10-08 11:20' },
    { id: 'u5', account: 'farmer1', pwd: '123456', name: '符明昌', role: 'farmer',
      org: '澄迈福山镇福橙种植基地', phone: '13500005678', region: '海南省 澄迈县',
      status: 'active', audit: 'approved', createdAt: '2026-06-11 08:05' },
    { id: 'u6', account: 'coop1', pwd: '123456', name: '海南热带果蔬联合社', role: 'coop',
      org: '海南热带果蔬产销专业合作社联合社', phone: '13400006789', region: '海南省 海口市 琼山区',
      status: 'active', audit: 'approved', createdAt: '2026-05-30 14:00' },
    { id: 'u7', account: 'gov1', pwd: '123456', name: '海南省农业农村厅监管处', role: 'regulator',
      org: '海南省农业农村厅 农产品质量安全监管处', phone: '13300007890', region: '海南省 海口市 美兰区',
      status: 'active', audit: 'approved', createdAt: '2026-04-01 09:00' },
    { id: 'u8', account: 'admin1', pwd: '123456', name: '平台运营中心', role: 'admin',
      org: '益智仁平台运营中心', phone: '13200008901', region: '海南省 海口市',
      status: 'active', audit: 'approved', createdAt: '2026-03-01 09:00' },

    /* 待审核的入驻申请（监管员来审） */
    { id: 'u9', account: 'coop2', pwd: '123456', name: '澄迈福橙种植合作社', role: 'coop',
      org: '澄迈县福山镇福橙种植专业合作社', phone: '13100009012', region: '海南省 澄迈县',
      status: 'pending', audit: 'pending', createdAt: '2026-11-15 16:22',
      qual: { license: '营业执照 琼-91469027-2026', cert: '绿色食品认证 NO.2026-1182', scale: '种植面积 320 亩，年产福橙 480 吨' } },
    { id: 'u10', account: 'buyer5', pwd: '123456', name: '鲜达商贸', role: 'buyer_small',
      org: '鲜达商贸有限公司', phone: '13100010123', region: '广东省 深圳市 宝安区',
      status: 'pending', audit: 'pending', createdAt: '2026-11-16 10:05',
      qual: { license: '营业执照 粤-91440300-2025', cert: '食品经营许可证 JY-2025-8842', scale: '月均采购 60 吨' } },
    { id: 'u11', account: 'farmer2', pwd: '123456', name: '林秀英', role: 'farmer',
      org: '陵水英州圣女果家庭农场', phone: '13100011234', region: '海南省 陵水黎族自治县',
      status: 'pending', audit: 'pending', createdAt: '2026-11-16 19:40',
      qual: { license: '家庭农场备案 琼-陵水-2026-0312', cert: '无公害农产品认证 NO.2026-0765', scale: '圣女果 86 亩' } }
  ],

  /* 货源（SKU） */
  goods: [
    { id: 'g1', supplierId: 'u6', name: '澄迈福橙·特级果', category: '柑橘类', spec: '75-80mm 果径 / 单果 200g±',
      origin: '海南 澄迈 福山镇', grade: '特级', price: 6.8, unit: '斤', stock: 12000, minQty: 100,
      image: 'assets/images/orange.jpg', tag: '当季现摘', sales: 8640, status: 'on', createdAt: '2026-11-01' },
    { id: 'g2', supplierId: 'u6', name: '澄迈福橙·一级果', category: '柑橘类', spec: '65-70mm 果径 / 单果 160g±',
      origin: '海南 澄迈 福山镇', grade: '一级', price: 5.2, unit: '斤', stock: 26000, minQty: 200,
      image: 'assets/images/product-orange.jpg', tag: '批发价', sales: 15230, status: 'on', createdAt: '2026-11-01' },
    { id: 'g3', supplierId: 'u6', name: '三亚金煌芒·一级果', category: '芒果类', spec: '单果 500-700g',
      origin: '海南 三亚 崖州区', grade: '一级', price: 4.5, unit: '斤', stock: 8000, minQty: 100,
      image: 'assets/images/mango.jpg', tag: '树上熟', sales: 4120, status: 'on', createdAt: '2026-10-22' },
    { id: 'g4', supplierId: 'u6', name: '白沙绿茶·明前特级', category: '茶叶', spec: '500g / 罐',
      origin: '海南 白沙 牙叉镇', grade: '特级', price: 380, unit: '罐', stock: 120, minQty: 2,
      image: 'assets/images/tea.jpg', tag: '明前采摘', sales: 386, status: 'on', createdAt: '2026-04-08' },
    { id: 'g5', supplierId: 'u6', name: '五指山野生蜂蜜', category: '干货', spec: '500g / 瓶',
      origin: '海南 五指山 水满乡', grade: '一级', price: 58, unit: '瓶', stock: 640, minQty: 10,
      image: 'assets/images/honey.jpg', tag: '深山原蜜', sales: 1120, status: 'on', createdAt: '2026-09-15' },
    { id: 'g6', supplierId: 'u6', name: '定安富硒香米', category: '粮油', spec: '25kg / 袋',
      origin: '海南 定安 龙湖镇', grade: '一级', price: 128, unit: '袋', stock: 900, minQty: 10,
      image: 'assets/images/rice.jpg', tag: '当年新米', sales: 2780, status: 'on', createdAt: '2026-10-05' },
    { id: 'g7', supplierId: 'u6', name: '海南山柚油·冷榨', category: '粮油', spec: '500ml / 瓶',
      origin: '海南 文昌 会文镇', grade: '一级', price: 68, unit: '瓶', stock: 480, minQty: 12,
      image: 'assets/images/product-honey.jpg', tag: '物理压榨', sales: 960, status: 'on', createdAt: '2026-08-20' },
    { id: 'g8', supplierId: 'u6', name: '海南热带果蔬礼盒', category: '干货', spec: '8 袋装 / 盒',
      origin: '海南 海口 琼山区', grade: '一级', price: 88, unit: '盒', stock: 260, minQty: 5,
      image: 'assets/images/grains.jpg', tag: '团购优选', sales: 520, status: 'off', createdAt: '2026-09-01' },

    /* 农户自有货源（u5 符明昌，入库/上架都用这条打样） */
    { id: 'g9', supplierId: 'u5', name: '福山符家福橙·果园直供', category: '柑橘类', spec: '70-80mm 果径 / 单果 180g±',
      origin: '海南 澄迈 福山镇', grade: '一级', price: 5.8, unit: '斤', stock: 2600, minQty: 50,
      image: 'assets/images/product-orange.jpg', tag: '农户直供', sales: 1180, status: 'on', createdAt: '2026-11-10' }
  ],

  /* 库存台账（按批次） */
  inventory: [
    { id: 'inv1', goodsId: 'g1', batch: 'B2026-1101', qty: 8000, unit: '斤', inAt: '2026-11-01', expireAt: '2026-12-20', warehouse: '澄迈福山一号仓', status: 'normal' },
    { id: 'inv2', goodsId: 'g1', batch: 'B2026-1108', qty: 4000, unit: '斤', inAt: '2026-11-08', expireAt: '2026-12-28', warehouse: '澄迈福山一号仓', status: 'normal' },
    { id: 'inv3', goodsId: 'g2', batch: 'B2026-1103', qty: 26000, unit: '斤', inAt: '2026-11-03', expireAt: '2027-01-10', warehouse: '澄迈福山二号仓', status: 'normal' },
    { id: 'inv4', goodsId: 'g3', batch: 'B2026-1025', qty: 8000, unit: '斤', inAt: '2026-10-25', expireAt: '2026-12-15', warehouse: '三亚崖州中转仓', status: 'normal' },
    { id: 'inv5', goodsId: 'g4', batch: 'B2026-0408', qty: 120, unit: '罐', inAt: '2026-04-08', expireAt: '2027-04-08', warehouse: '白沙恒温仓', status: 'normal' },
    { id: 'inv6', goodsId: 'g5', batch: 'B2026-0915', qty: 640, unit: '瓶', inAt: '2026-09-15', expireAt: '2027-09-15', warehouse: '五指山仓', status: 'normal' },
    { id: 'inv7', goodsId: 'g6', batch: 'B2026-1005', qty: 900, unit: '袋', inAt: '2026-10-05', expireAt: '2027-04-05', warehouse: '定安粮库', status: 'normal' },
    { id: 'inv8', goodsId: 'g7', batch: 'B2026-0820', qty: 480, unit: '瓶', inAt: '2026-08-20', expireAt: '2027-08-20', warehouse: '文昌会文仓', status: 'normal' },
    { id: 'inv9', goodsId: 'g2', batch: 'B2026-1012', qty: 1200, unit: '斤', inAt: '2026-10-12', expireAt: '2026-12-05', warehouse: '澄迈福山二号仓', status: 'warning' },
    { id: 'inv10', goodsId: 'g9', batch: 'B2026-1110', qty: 2600, unit: '斤', inAt: '2026-11-10', expireAt: '2027-01-05', warehouse: '澄迈福山·符家果场仓', status: 'normal' }
  ],

  /* 订单 */
  orders: [
    { id: 'o1', no: 'OG20261112001', buyerId: 'u2', supplierId: 'u6',
      items: [{ goodsId: 'g1', name: '澄迈福橙·特级果', qty: 800, price: 6.8, unit: '斤' }],
      amount: 5440, status: 'completed', createdAt: '2026-11-12 09:14',
      address: '海南省 海口市 琼山区 南北水果批发市场 3 号库', remark: '需分两车发', paid: true,
      logistics: [
        { node: '已出库', time: '2026-11-12 16:30', desc: '澄迈福山一号仓 出库，装箱批次 B2026-1101' },
        { node: '运输中', time: '2026-11-12 19:05', desc: '澄迈 → 海口 干线运输，车牌 琼A·8821F' },
        { node: '已签收', time: '2026-11-13 10:20', desc: '海口南北水果批发市场 3 号库 签收' },
        { node: '已完成', time: '2026-11-13 10:22', desc: '订单完成，已生成对账记录' }
      ] },
    { id: 'o2', no: 'OG20261115002', buyerId: 'u3', supplierId: 'u6',
      items: [{ goodsId: 'g2', name: '澄迈福橙·一级果', qty: 3000, price: 5.2, unit: '斤' }],
      amount: 15600, status: 'in_transit', createdAt: '2026-11-15 14:02',
      address: '海南省 海口市 美兰区 供销冷链 1 号月台', remark: '走冷链，车厢温度 4-6℃', paid: true,
      logistics: [
        { node: '已出库', time: '2026-11-16 08:10', desc: '澄迈福山二号仓 出库，装箱批次 B2026-1103' },
        { node: '运输中', time: '2026-11-16 12:40', desc: '澄迈 → 海口 冷链运输，车牌 琼A·6607A' }
      ] },
    { id: 'o3', no: 'OG20261116003', buyerId: 'u4', supplierId: 'u6',
      items: [
        { goodsId: 'g4', name: '白沙绿茶·明前特级', qty: 40, price: 380, unit: '罐' },
        { goodsId: 'g5', name: '五指山野生蜂蜜', qty: 60, price: 58, unit: '瓶' }
      ],
      amount: 18680, status: 'pending_confirm', createdAt: '2026-11-16 15:36',
      address: '海南省 海口市 美兰区 海航物业 职工之家', remark: '工会年终福利，需开专票', paid: false, logistics: [] },
    { id: 'o4', no: 'OG20261110004', buyerId: 'u1', supplierId: 'u6',
      items: [{ goodsId: 'g1', name: '澄迈福橙·特级果', qty: 100, price: 6.8, unit: '斤' }],
      amount: 680, status: 'received', createdAt: '2026-11-10 20:11',
      address: '海南省 海口市 龙华区 滨海大道 12 号', remark: '', paid: true,
      logistics: [
        { node: '已出库', time: '2026-11-11 09:00', desc: '澄迈福山一号仓 出库' },
        { node: '运输中', time: '2026-11-11 11:20', desc: '澄迈 → 海口 同城配送' },
        { node: '已签收', time: '2026-11-11 16:40', desc: '本人签收' }
      ] },
    { id: 'o8', no: 'OG20261116008', buyerId: 'u1', supplierId: 'u6',
      items: [{ goodsId: 'g2', name: '澄迈福橙·一级果', qty: 200, price: 5.2, unit: '斤' }],
      amount: 1040, status: 'pending_confirm', createdAt: '2026-11-16 18:22',
      address: '海南省 海口市 龙华区 滨海大道 12 号', remark: '周末送到即可', paid: false, logistics: [] },
    { id: 'o9', no: 'OG20261028009', buyerId: 'u1', supplierId: 'u6',
      items: [{ goodsId: 'g5', name: '五指山野生蜂蜜', qty: 20, price: 58, unit: '瓶' }],
      amount: 1160, status: 'completed', createdAt: '2026-10-28 10:30',
      address: '海南省 海口市 龙华区 滨海大道 12 号', remark: '送人用，请包装结实', paid: true,
      logistics: [
        { node: '已出库', time: '2026-10-28 15:00', desc: '五指山仓 出库' },
        { node: '运输中', time: '2026-10-29 08:20', desc: '五指山 → 海口 干线运输' },
        { node: '已签收', time: '2026-10-30 12:10', desc: '本人签收' },
        { node: '已完成', time: '2026-10-30 12:12', desc: '订单完成' }
      ] },
    { id: 'o10', no: 'OG20261117010', buyerId: 'u1', supplierId: 'u6',
      items: [{ goodsId: 'g6', name: '定安富硒香米', qty: 30, price: 128, unit: '袋' }],
      amount: 3840, status: 'in_transit', createdAt: '2026-11-17 09:05',
      address: '海南省 海口市 龙华区 滨海大道 12 号', remark: '', paid: true,
      logistics: [
        { node: '已出库', time: '2026-11-17 11:30', desc: '定安粮库 出库，装箱批次 B2026-1005' },
        { node: '运输中', time: '2026-11-17 14:10', desc: '定安 → 海口 干线运输，车牌 琼A·3392G' }
      ] },
    { id: 'o5', no: 'OG20261117005', buyerId: 'u2', supplierId: 'u6',
      items: [{ goodsId: 'g6', name: '定安富硒香米', qty: 500, price: 128, unit: '袋' }],
      amount: 64000, status: 'preparing', createdAt: '2026-11-17 08:48',
      address: '海南省 海口市 琼山区 南北水果批发市场 3 号库', remark: '月底前到货', paid: true, logistics: [] },
    { id: 'o6', no: 'OG20261114006', buyerId: 'u3', supplierId: 'u6',
      items: [{ goodsId: 'g3', name: '三亚金煌芒·一级果', qty: 2000, price: 4.5, unit: '斤' }],
      amount: 9000, status: 'shipped', createdAt: '2026-11-14 11:25',
      address: '海南省 海口市 美兰区 供销冷链 3 号月台', remark: '', paid: true,
      logistics: [{ node: '已出库', time: '2026-11-16 07:30', desc: '三亚崖州中转仓 出库，装箱批次 B2026-1025' }] },
    { id: 'o7', no: 'OG20261113007', buyerId: 'u4', supplierId: 'u6',
      items: [{ goodsId: 'g8', name: '海南热带果蔬礼盒', qty: 120, price: 88, unit: '盒' }],
      amount: 10560, status: 'rejected', createdAt: '2026-11-13 10:05',
      address: '海南省 海口市 美兰区 海航物业 工会', remark: '需 11 月底前到货', paid: false, logistics: [],
      rejectReason: '该礼盒当前缺货，建议改选福橙礼盒' }
  ],

  /* 生产档案 - 果园地块 */
  plots: [
    { id: 'p1', farmerId: 'u5', coopId: 'u6', name: '福山镇 1 号果园', crop: '福橙', area: 68,
      location: '澄迈县福山镇 花场村 东排组', variety: '红江橙', plantYear: 2016, trees: 2720, status: 'normal' },
    { id: 'p2', farmerId: 'u5', coopId: 'u6', name: '福山镇 2 号果园', crop: '福橙', area: 42,
      location: '澄迈县福山镇 花场村 西排组', variety: '红江橙', plantYear: 2019, trees: 1680, status: 'normal' },
    { id: 'p3', farmerId: 'u5', coopId: 'u6', name: '福山镇 3 号果园（示范园）', crop: '福橙', area: 120,
      location: '澄迈县福山镇 敦隆村', variety: '红江橙', plantYear: 2014, trees: 4800, status: 'normal' }
  ],

  /* 农事操作记录 */
  farmingLogs: [
    { id: 'f1', plotId: 'p1', date: '2026-03-12', type: '施肥', desc: '春季催芽肥，有机肥 800kg / 亩，配合少量复合肥', operator: '符明昌' },
    { id: 'f2', plotId: 'p1', date: '2026-05-06', type: '病虫害防治', desc: '悬挂黄板 40 张，喷施生物农药（苦参碱），未使用高毒农药', operator: '符明昌' },
    { id: 'f3', plotId: 'p1', date: '2026-07-18', type: '疏果', desc: '人工疏果，保留叶果比 60:1', operator: '符明昌' },
    { id: 'f4', plotId: 'p2', date: '2026-04-02', type: '修剪', desc: '冬季修剪收尾，去除病枝弱枝', operator: '符明昌' },
    { id: 'f5', plotId: 'p3', date: '2026-09-20', type: '灌溉', desc: '滴灌补水，单次 12 立方 / 亩', operator: '符明昌' },
    { id: 'f6', plotId: 'p1', date: '2026-10-28', type: '采收前检测', desc: '糖度抽检 13.2°Bx，农残快检合格', operator: '联合社质检员 王海梅' }
  ],

  /* 采摘与分级记录 */
  harvests: [
    { id: 'h1', plotId: 'p1', batch: 'B2026-1101', date: '2026-11-01', qty: 8000, unit: '斤',
      gradeRatio: '特级 62% / 一级 30% / 等外 8%', picker: '采果队 12 人', quality: '糖度 13.2°Bx，果面洁净' },
    { id: 'h2', plotId: 'p1', batch: 'B2026-1108', date: '2026-11-08', qty: 4000, unit: '斤',
      gradeRatio: '特级 58% / 一级 34% / 等外 8%', picker: '采果队 9 人', quality: '糖度 13.6°Bx' },
    { id: 'h3', plotId: 'p2', batch: 'B2026-1103', date: '2026-11-03', qty: 26000, unit: '斤',
      gradeRatio: '特级 40% / 一级 52% / 等外 8%', picker: '采果队 18 人', quality: '糖度 12.8°Bx' }
  ],

  /* 溯源码 */
  traces: [
    { code: 'OG26A1101001', goodsId: 'g1', batch: 'B2026-1101', plotId: 'p1', harvestId: 'h1',
      orderId: 'o1', coopId: 'u6', createdAt: '2026-11-12', scanCount: 37,
      events: [
        { time: '2026-03-12', title: '春季施肥', desc: '福山镇 1 号果园，有机肥 800kg/亩', type: 'farming' },
        { time: '2026-05-06', title: '绿色防控', desc: '黄板 + 生物农药，未使用高毒农药', type: 'farming' },
        { time: '2026-10-28', title: '采收前检测', desc: '糖度 13.2°Bx，农残快检合格', type: 'check' },
        { time: '2026-11-01', title: '采摘分级', desc: '批次 B2026-1101，特级 62%，共 8000 斤', type: 'harvest' },
        { time: '2026-11-12', title: '装箱出库', desc: '澄迈福山一号仓，绑定订单 OG20261112001', type: 'logistics' },
        { time: '2026-11-13', title: '签收入库', desc: '海口南北水果批发市场 3 号库', type: 'logistics' }
      ] },
    { code: 'OG26A1103002', goodsId: 'g2', batch: 'B2026-1103', plotId: 'p2', harvestId: 'h3',
      orderId: 'o2', coopId: 'u6', createdAt: '2026-11-16', scanCount: 12,
      events: [
        { time: '2026-04-02', title: '冬季修剪', desc: '福山镇 2 号果园', type: 'farming' },
        { time: '2026-11-03', title: '采摘分级', desc: '批次 B2026-1103，一级果 52%', type: 'harvest' },
        { time: '2026-11-16', title: '冷链出库', desc: '澄迈福山二号仓，绑定订单 OG20261115002', type: 'logistics' }
      ] },
    { code: 'OG26A1025003', goodsId: 'g3', batch: 'B2026-1025', plotId: 'p1', harvestId: 'h1',
      orderId: 'o6', coopId: 'u6', createdAt: '2026-11-16', scanCount: 5,
      events: [
        { time: '2026-10-25', title: '入库', desc: '三亚崖州中转仓，三亚金煌芒一级果', type: 'logistics' },
        { time: '2026-11-16', title: '出库', desc: '绑定订单 OG20261114006', type: 'logistics' }
      ] },
    { code: 'OG26A0820004', goodsId: 'g7', batch: 'B2026-0820', plotId: 'p3', harvestId: 'h1',
      orderId: null, coopId: 'u6', createdAt: '2026-08-20', scanCount: 3,
      events: [
        { time: '2026-08-20', title: '压榨灌装', desc: '文昌会文镇冷榨车间，物理压榨', type: 'harvest' },
        { time: '2026-08-21', title: '入库', desc: '文昌会文仓', type: 'logistics' }
      ] }
  ],

  /* 售后工单 */
  tickets: [
    { id: 't1', orderId: 'o4', buyerId: 'u1', goodsId: 'g1', type: '质量问题',
      desc: '收到后有 6 斤果子表皮有轻微碰伤，疑似运输挤压', images: 2,
      status: 'resolved', createdAt: '2026-11-12 09:20', deadline: '2026-11-14 09:20',
      handler: '海南热带果蔬联合社', resolution: '核实为装箱挤压，已补偿 8 斤同规格果，客户接受' },
    { id: 't2', orderId: 'o1', buyerId: 'u2', goodsId: 'g1', type: '数量差异',
      desc: '实收 792 斤，与订单 800 斤差 8 斤', images: 1,
      status: 'processing', createdAt: '2026-11-13 14:05', deadline: '2026-11-15 14:05',
      handler: '海南热带果蔬联合社', resolution: '' },
    { id: 't3', orderId: 'o2', buyerId: 'u3', goodsId: 'g2', type: '质量问题',
      desc: '冷链车厢温度记录缺失，要求补传温控记录', images: 0,
      status: 'overdue', createdAt: '2026-11-12 10:30', deadline: '2026-11-14 10:30',
      handler: '海南热带果蔬联合社', resolution: '' },
    { id: 't4', orderId: 'o4', buyerId: 'u1', goodsId: 'g1', type: '售后咨询',
      desc: '想确认溯源码怎么扫，包装上的码扫不出来', images: 1,
      status: 'open', createdAt: '2026-11-16 21:10', deadline: '2026-11-18 21:10',
      handler: '', resolution: '' }
  ],

  /* 消息通知 */
  messages: [
    { id: 'm1', toRole: 'buyer', toUserId: null, title: '订单已出库', body: '订单 OG20261115002 已从澄迈福山二号仓出库，冷链运输中。',
      time: '2026-11-16 12:40', read: false, type: 'order' },
    { id: 'm2', toRole: 'buyer', toUserId: null, title: '订单待确认', body: '您有 1 笔订单已提交，等待联合社确认库存与发货安排。',
      time: '2026-11-16 15:36', read: false, type: 'order' },
    { id: 'm3', toRole: 'supplier', toUserId: null, title: '新订单待接单', body: '海航物业工会 提交团购订单 OG20261116003，金额 ¥18,680。',
      time: '2026-11-16 15:36', read: false, type: 'order' },
    { id: 'm4', toRole: 'supplier', toUserId: null, title: '售后工单超时预警', body: '工单 t3 已超过处理时限 24 小时，请尽快处理。',
      time: '2026-11-15 10:30', read: false, type: 'ticket' },
    { id: 'm5', toRole: 'regulator', toUserId: null, title: '入驻资质待审核', body: '澄迈福橙种植合作社 等 3 家主体提交了入驻资质，等待审核。',
      time: '2026-11-16 19:40', read: false, type: 'audit' },
    { id: 'm6', toRole: 'regulator', toUserId: null, title: '溯源码异常扫描', body: '溯源码 OG26A1025003 在 2 小时内被扫描 5 次，分布 3 个市县。',
      time: '2026-11-16 20:15', read: true, type: 'warning' },
    { id: 'm7', toRole: 'admin', toUserId: null, title: '系统日检完成', body: '2026-11-16 数据备份完成，异常日志 2 条。',
      time: '2026-11-17 01:00', read: false, type: 'system' }
  ],

  /* 操作日志 */
  logs: [
    { id: 'l1', userId: 'u7', userName: '海南省农业农村厅监管处', action: '审核入驻资质', target: '海南热带果蔬联合社', result: '通过', time: '2026-11-02 10:20', ip: '10.20.3.11' },
    { id: 'l2', userId: 'u6', userName: '海南热带果蔬联合社', action: '生成溯源码', target: '批次 B2026-1101（200 枚）', result: '成功', time: '2026-11-12 09:05', ip: '10.20.8.42' },
    { id: 'l3', userId: 'u6', userName: '海南热带果蔬联合社', action: '出库确认', target: '订单 OG20261112001', result: '成功', time: '2026-11-12 16:30', ip: '10.20.8.42' },
    { id: 'l4', userId: 'u8', userName: '平台运营中心', action: '冻结账号', target: 'buyer6（异常登录）', result: '成功', time: '2026-11-14 11:02', ip: '10.20.1.5' },
    { id: 'l5', userId: 'u7', userName: '海南省农业农村厅监管处', action: '导出监管报表', target: '2026 年 10 月产销月报', result: '成功', time: '2026-11-15 16:40', ip: '10.20.3.11' },
    { id: 'l6', userId: 'u6', userName: '海南热带果蔬联合社', action: '修改货源价格', target: 'g2 澄迈福橙·一级果 5.0→5.2', result: '成功', time: '2026-11-16 08:08', ip: '10.20.8.42' }
  ],

  /* 在线客服：用户（采购方）与超级管理员（平台运营）之间的双向对话 */
  conversations: [
    {
      id: 'cv1', userId: 'u1', userName: '陈晓雨', org: '个人', userRole: 'buyer_individual',
      topic: '澄迈福橙到货后发现两箱磕碰，想申请售后',
      status: 'open', updatedAt: '2026-11-25 10:42',
      unreadAdmin: 1, unreadUser: 0,
      msgs: [
        { id: 'cm1', from: 'user', text: '你好，订单 OG20261115002 昨天到货，有两箱福橙表皮磕碰，怎么处理？', time: '2026-11-25 10:20' },
        { id: 'cm2', from: 'admin', text: '您好，我是益智仁平台客服。麻烦拍一下外箱和果面照片，我在售后工单里给您登记。', time: '2026-11-25 10:26' },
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
        { id: 'cm5', from: 'user', text: '我们团购的 400 箱果蔬礼盒，能不能分三批发到美兰区三个点？', time: '2026-11-24 15:48' },
        { id: 'cm6', from: 'admin', text: '可以的。请把三个收货地址和各自箱数发我，我让供应方拆单，运费按实际趟次结算。', time: '2026-11-24 16:05' }
      ]
    }
  ]
};

/* 把版本号挂到 SEED 上，供 api.js 判断是否需要重灌种子 */
SEED.seedVersion = SEED_VERSION;
