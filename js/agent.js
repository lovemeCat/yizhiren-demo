/* ==========================================================================
   js/agent.js —— 智能体（AI 助手）入口
   --------------------------------------------------------------------------
   这个文件是留给「智能体同学」的接入位置，页面其它部分不用改。

   前端只做三件事：悬浮按钮、对话面板、把问题交给 API.askAgent()。
   真正的模型调用在后端（POST /agent/chat），浏览器不直连第三方，
   避免 CORS 拦截和密钥泄露。

   mock 模式下 api.js 里已内置规则问答，断网也能演示；
   接后端时把 api.js 顶部 CONFIG.mode 改成 'http' 即可，本文件不用动。
   ========================================================================== */

(function () {
  'use strict';

  var KEY_PREFIX = 'yzr_agent_msgs_';   /* 会话记录按账号隔离，仅本机保存 */
  var LEGACY_KEY = 'yzr_agent_msgs';    /* 旧版全局键，登录时清掉，避免串号 */
  var MAX_KEEP = 30;
  var mounted = false;
  var busy = false;
  var history = [];

  /* 每个登录账号一条独立的对话记录：换账号不会再看到上一个人的聊天 */
  function storeKey() {
    var u = (window.Auth && Auth.user && Auth.user()) || null;
    return KEY_PREFIX + (u && u.id ? u.id : 'guest');
  }

  /* ---------- 样式：自带一份，避免动 common.css ---------- */
  function injectStyle() {
    if (document.getElementById('agentStyle')) return;
    var css = ''
      + '.agent-fab{position:fixed;right:22px;bottom:22px;z-index:60;width:52px;height:52px;border:0;border-radius:50%;'
      + 'background:linear-gradient(135deg,#2f7d5d,#1f5c44);color:#fff;cursor:pointer;box-shadow:0 6px 18px rgba(20,60,45,.28);'
      + 'display:flex;align-items:center;justify-content:center;transition:transform .16s ease,box-shadow .16s ease}'
      + '.agent-fab:hover{transform:translateY(-2px);box-shadow:0 10px 22px rgba(20,60,45,.34)}'
      + '.agent-fab .dot{position:absolute;top:-3px;right:-3px;width:12px;height:12px;border-radius:50%;background:#f2b53c;'
      + 'border:2px solid #fff}'
      + '.agent-panel{position:fixed;right:22px;bottom:88px;z-index:61;width:360px;max-width:calc(100vw - 32px);'
      + 'max-height:min(70vh,560px);display:none;flex-direction:column;background:#fff;border-radius:16px;'
      + 'box-shadow:0 18px 48px rgba(16,42,32,.24);overflow:hidden;font-size:14px}'
      + '.agent-panel.is-open{display:flex}'
      + '.agent-head{display:flex;align-items:center;gap:10px;padding:14px 16px;background:linear-gradient(135deg,#2f7d5d,#24624a);color:#fff}'
      + '.agent-head b{font-size:15px;font-weight:600}'
      + '.agent-head span{font-size:12px;opacity:.82}'
      + '.agent-close{margin-left:auto;background:transparent;border:0;color:#fff;cursor:pointer;font-size:18px;line-height:1;padding:4px}'
      + '.agent-body{flex:1;overflow-y:auto;padding:14px 16px;background:#f7f9f8;display:flex;flex-direction:column;gap:10px}'
      + '.agent-msg{max-width:88%;padding:9px 12px;border-radius:12px;line-height:1.55;white-space:pre-wrap;word-break:break-word}'
      + '.agent-msg.bot{background:#fff;color:#23342c;border:1px solid #e4ebe7;align-self:flex-start}'
      + '.agent-msg.me{background:#2f7d5d;color:#fff;align-self:flex-end}'
      + '.agent-msg.tip{background:transparent;border:0;color:#7d8f87;font-size:12px;align-self:center;text-align:center}'
      + '.agent-quick{display:flex;flex-wrap:wrap;gap:8px;padding:0 16px 12px;background:#f7f9f8}'
      + '.agent-chip{border:1px solid #d9e4de;background:#fff;color:#2f7d5d;border-radius:999px;padding:6px 11px;'
      + 'font-size:12px;cursor:pointer;transition:background .14s ease}'
      + '.agent-chip:hover{background:#eef5f1}'
      + '.agent-foot{padding:10px 14px;border-top:1px solid #e8eeeb;background:#fff}'
      + '.agent-bar{display:flex;align-items:center;gap:6px;border:1px solid #dfe8e3;border-radius:20px;padding:3px 3px 3px 14px;'
      + 'transition:border-color .16s ease,box-shadow .16s ease}'
      + '.agent-bar:focus-within{border-color:#2f7d5d;box-shadow:0 0 0 3px #eef5f1}'
      + '.agent-input{flex:1;border:0;background:transparent;padding:7px 0;font-size:13.5px;outline:none;resize:none;'
      + 'height:34px;max-height:96px;line-height:1.5;font-family:inherit}'
      + '.agent-send{flex:0 0 auto;width:32px;height:32px;border:0;border-radius:50%;background:#2f7d5d;color:#fff;cursor:pointer;'
      + 'display:flex;align-items:center;justify-content:center;transition:background .14s ease}'
      + '.agent-send:hover:not(:disabled){background:#24624a}'
      + '.agent-send:disabled{opacity:.45;cursor:default}';
    var el = document.createElement('style');
    el.id = 'agentStyle';
    el.textContent = css;
    document.head.appendChild(el);
  }

  /* ---------- 会话记录 ---------- */
  function loadHistory() {
    try { window.localStorage.removeItem(LEGACY_KEY); } catch (e) {}
    try {
      var raw = window.localStorage.getItem(storeKey());
      history = raw ? JSON.parse(raw) : [];
    } catch (e) { history = []; }
    if (!Array.isArray(history)) history = [];
    if (!history.length) {
      var r = ((window.Auth && Auth.user && Auth.user()) || {}).role || 'guest';
      var hello = r === 'admin'
        ? '我是益智仁的业务助手。可以问我账号状态、操作日志、待审核的入驻申请。'
        : r === 'regulator'
          ? '我是益智仁的业务助手。可以问我监管工单、扫码异常线索、库存预警。'
          : '我是益智仁的业务助手。可以问我订单到哪了、某个溯源码有什么记录、库存有没有预警。';
      history = [{ from: 'bot', text: hello }];
    }
  }

  function saveHistory() {
    try { window.localStorage.setItem(storeKey(), JSON.stringify(history.slice(-MAX_KEEP))); } catch (e) {}
  }

  function bubble(from, text) {
    var body = document.getElementById('agentBody');
    var el = document.createElement('div');
    el.className = 'agent-msg ' + from;
    el.textContent = text;
    body.appendChild(el);
    body.scrollTop = body.scrollHeight;
    return el;
  }

  /* ---------- 上下文：让智能体知道「谁在哪个页面看什么」 ---------- */
  function buildContext() {
    var user = (window.Auth && Auth.user && Auth.user()) || null;
    var path = (window.location.pathname || '').split('/').pop() || 'index.html';
    var m = (window.location.search || '').match(/[?&]code=([^&]+)/);
    var om = (window.location.search || '').match(/[?&]id=([^&]+)/);
    return {
      role: user ? user.role : 'guest',
      name: user ? user.name : '',
      page: path,
      title: document.title || '',
      code: m ? decodeURIComponent(m[1]) : '',
      orderId: om ? decodeURIComponent(om[1]) : ''
    };
  }

  /* ---------- 发问 ---------- */
  function send(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    var input = document.getElementById('agentInput');
    if (input) { input.value = ''; input.style.height = '34px'; }
    bubble('me', text);
    history.push({ from: 'me', text: text });
    saveHistory();

    busy = true;
    var btn = document.getElementById('agentSend');
    if (btn) btn.disabled = true;
    var wait = bubble('tip', '正在结合平台数据整理…');

    API.askAgent(text, buildContext()).then(function (res) {
      wait.remove();
      var ans = (res && res.answer) || '暂时没有得到回答，可以换个说法再问一次。';
      bubble('bot', ans);
      history.push({ from: 'bot', text: ans });
      saveHistory();
    }).catch(function (err) {
      wait.remove();
      bubble('bot', '连接助手失败：' + ((err && err.message) || err) + '。演示模式下请确认 api.js 的 mode 是 mock。');
    }).then(function () {
      busy = false;
      if (btn) btn.disabled = false;
    });
  }

  /* ---------- 挂载 ---------- */
  function mount() {
    if (mounted) return;
    mounted = true;
    injectStyle();
    loadHistory();

    var fab = document.createElement('button');
    fab.className = 'agent-fab';
    fab.title = '智能助手';
    fab.innerHTML = (window.UI && UI.icon ? UI.icon('bot', 'i24') : 'AI') + '<span class="dot"></span>';
    document.body.appendChild(fab);

    var panel = document.createElement('div');
    panel.className = 'agent-panel';
    panel.id = 'agentPanel';
    panel.innerHTML = ''
      + '<div class="agent-head">'
      +   '<b>业务助手</b><span>基于平台数据回答</span>'
      +   '<button class="agent-close" id="agentClose" aria-label="关闭">×</button>'
      + '</div>'
      + '<div class="agent-body" id="agentBody"></div>'
      + '<div class="agent-quick" id="agentQuick"></div>'
      + '<div class="agent-foot">'
      +   '<div class="agent-bar">'
      +     '<textarea class="agent-input" id="agentInput" rows="1" placeholder="问点具体的，例如：这单为什么卡在备货"></textarea>'
      +     '<button class="agent-send" id="agentSend" type="button" title="发送" aria-label="发送"></button>'
      +   '</div>'
      + '</div>';
    document.body.appendChild(panel);

    /* 快捷问题按角色给：超级管理员看账号/日志/审核，用户看订单/溯源/库存 */
    var role = ((window.Auth && Auth.user && Auth.user()) || {}).role || 'guest';
    var CHIPS = {
      admin: [
        ['有哪些账号异常或被冻结', '账号情况'],
        ['最近有什么操作记录', '操作日志'],
        ['待审核的入驻申请有几份', '入驻审核'],
        ['我当前角色能做什么', '我的权限']
      ],
      buyer: [
        ['这一单到哪了', '订单进度'],
        ['这个溯源码有什么记录', '溯源码档案'],
        ['库存有没有预警', '库存预警'],
        ['我当前角色能做什么', '我的权限']
      ]
    };
    var chips = role === 'admin' ? CHIPS.admin : CHIPS.buyer;
    var quick = document.getElementById('agentQuick');
    chips.forEach(function (c) {
      var b = document.createElement('button');
      b.className = 'agent-chip';
      b.setAttribute('data-q', c[0]);
      b.textContent = c[1];
      quick.appendChild(b);
    });


    history.forEach(function (m) { bubble(m.from === 'me' ? 'me' : 'bot', m.text); });

    fab.addEventListener('click', function () {
      if (panel.classList.contains('is-open')) {
        panel.classList.remove('is-open');
        return;
      }
      panel.classList.add('is-open');
      var body = document.getElementById('agentBody');
      body.scrollTop = body.scrollHeight;
      var input = document.getElementById('agentInput');
      if (input) window.setTimeout(function () { input.focus(); }, 60);
    });
    document.getElementById('agentClose').addEventListener('click', function () {
      panel.classList.remove('is-open');
    });
    document.getElementById('agentSend').addEventListener('click', function () {
      send(document.getElementById('agentInput').value);
    });
    /* 输入条：单行起步，最多撑到 96px */
    var agentInput = document.getElementById('agentInput');
    var agentSend = document.getElementById('agentSend');
    agentSend.innerHTML = (window.UI && UI.icon ? UI.icon('send', 'i16') : '发送');
    var grow = function () {
      agentInput.style.height = 'auto';
      agentInput.style.height = Math.min(agentInput.scrollHeight, 96) + 'px';
    };
    agentInput.addEventListener('input', grow);
    agentInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(this.value); grow(); }
    });
    panel.querySelectorAll('.agent-chip').forEach(function (chip) {
      chip.addEventListener('click', function () { send(chip.getAttribute('data-q')); });
    });
  }

  window.Agent = { mount: mount };
})();
