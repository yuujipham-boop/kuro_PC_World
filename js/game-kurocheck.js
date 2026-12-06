/* Kuro PC World - KuroCheck report paste bridge (100% local parse, no upload). */
(function () {
  'use strict';
  const KG = window.KuroGame;
  const R = () => KG.data.REPAIR;
  const { h, btn, sfx } = KG;
  const UI = KG.ui;

  const DISCLAIMER = 'Gợi ý từ dữ liệu dán vào — Kuro không thay thế kiểm tra tay. Luôn đối chiếu trước khi sửa hoặc báo giá.';

  function stripHtml(s) {
    if (s.indexOf('<') < 0) return s;
    const d = document.createElement('div');
    d.innerHTML = s;
    return d.textContent || '';
  }

  function parseLines(text) {
    const out = {};
    const lines = stripHtml(text).split(/\r?\n/);
    lines.forEach((line) => {
      const t = line.trim();
      if (!t) return;
      const m = /^([^:=|]{2,60})\s*[:=|]\s*(.+)$/.exec(t);
      if (m) out[m[1].trim().toLowerCase()] = m[2].trim();
      else if (/^\d+\./.test(t)) out['line_' + Object.keys(out).length] = t.replace(/^\d+\.\s*/, '');
    });
    return out;
  }

  function parseReport(text) {
    text = (text || '').trim();
    if (!text) return { error: 'Chưa có nội dung' };
    let json = null;
    if (text.charAt(0) === '{' || text.charAt(0) === '[') {
      try { json = JSON.parse(text); } catch (e) { /* fall through */ }
    }
    const flat = {};
    const merge = (obj, pre) => {
      if (!obj || typeof obj !== 'object') return;
      Object.keys(obj).forEach((k) => {
        const v = obj[k];
        const key = (pre ? pre + '.' : '') + String(k).toLowerCase();
        if (v != null && typeof v === 'object' && !Array.isArray(v)) merge(v, key);
        else flat[key] = Array.isArray(v) ? v.join('; ') : String(v);
      });
    };
    if (json) merge(json, '');
    const kv = parseLines(text);
    Object.assign(flat, kv);
    const blob = Object.values(flat).join(' ').toLowerCase() + ' ' + text.toLowerCase();
    const get = (...keys) => {
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i].toLowerCase();
        if (flat[k]) return flat[k];
        const hit = Object.keys(flat).find((x) => x.indexOf(k) >= 0);
        if (hit) return flat[hit];
      }
      return '';
    };
    const smart = [];
    Object.keys(flat).forEach((k) => {
      if (/smart|reallocated|pending|health|percentage used|wear/i.test(k + ' ' + flat[k])) {
        smart.push({ key: k, val: flat[k] });
      }
    });
    return {
      json: !!json,
      flat,
      blob,
      model: get('model', 'system', 'product', 'computername', 'machine'),
      cpu: get('cpu', 'processor', 'bios.cpu'),
      gpu: get('gpu', 'graphics', 'video', 'display adapter'),
      ram: get('ram', 'memory', 'installed ram'),
      battery: get('battery', 'design capacity', 'full charge', 'wear', 'cycle'),
      temp: get('temperature', 'temp', 'cpu temp', 'gpu temp', 'junction'),
      errors: Object.keys(flat).filter((k) => /error|fail|critical|warning|bsod|bugcheck|event/i.test(k))
        .map((k) => k + ': ' + flat[k]),
      smart,
      rawLen: text.length
    };
  }

  function scoreText(hay, needle) {
    if (!needle) return 0;
    const n = String(needle).toLowerCase();
    let s = 0;
    n.split(/[\s,/()-]+/).filter((w) => w.length > 2).forEach((w) => {
      if (hay.indexOf(w) >= 0) s += w.length > 5 ? 3 : 1;
    });
    return s;
  }

  function suggest(parsed) {
    const hay = parsed.blob || '';
    const kb = R().FACT_KB;
    const kbHits = [];
    if (kb && kb.items) {
      Object.values(kb.items).forEach((it) => {
        const sc = scoreText(hay, [it.brand, it.model, it.title, it.symptom, it.cause].join(' '));
        if (sc > 2) kbHits.push({ sc, it });
      });
    }
    kbHits.sort((a, b) => b.sc - a.sc);
    const caseHits = [];
    R().CASES.forEach((c) => {
      const sc = scoreText(hay, [c.brand, c.model, c.name, c.cause, c.tag].join(' '));
      if (sc > 3) caseHits.push({ sc, c });
    });
    caseHits.sort((a, b) => b.sc - a.sc);

    const rules = [];
    if (/percentage used|wear level|health.*\b([89]\d|1\d\d)\b/i.test(hay) || /smart.*fail|reallocated|pending sector/i.test(hay)) {
      rules.push('SMART/health báo bất thường — cân nhắc sao lưu gấp, kiểm firmware SSD (Samsung 980/990) và thay ổ nếu reallocated/pending tăng.');
    }
    if (/battery|pin.*(wear|chai|design capacity)/i.test(hay) && /\b([1-9]\d|100)\s*%/.test(hay)) {
      rules.push('Pin có dấu hiệu chai — đo wear % trong battery report; nếu phồng hoặc chỉ sạc 60% kiểm tra Conservation Mode (Lenovo) hoặc adapter ID (Dell).');
    }
    if (/temperature|cpu.*°|junction|thermal|throttl/i.test(hay) && /\b(9[0-9]|1\d{2})\b/.test(hay)) {
      rules.push('Nhiệt cao / throttle — vệ sinh bụi, kiểm tra keo/tản, VRAM junction (GPU), không chắc chắn thì đừng ép xung.');
    }
    if (/event.?41|kernel-power|bugcheck|0x[0-9a-f]{3,}/i.test(hay)) {
      rules.push('Event 41 / BSOD — xem minidump, kiểm tra PSU (+12V tải), RAM MemTest, driver GPU; Intel 13/14 gen: microcode mới.');
    }
    if (/bitlocker|recovery key/i.test(hay)) {
      rules.push('BitLocker recovery — lấy khóa 48 số từ Microsoft account trước khi đổi TPM/BIOS.');
    }
    if (/thunderbolt|usb-c.*dock|nvm/i.test(hay) && /fail|error|missing/i.test(hay)) {
      rules.push('Thunderbolt/USB-C — cập nhật driver + firmware NVM (ThinkPad 2018-19 table Lenovo).');
    }
    if (/12vhpwr|power connector|melting/i.test(hay)) {
      rules.push('Nguồn GPU 12VHPWR — soi khe cắm, uốn dây thẳng, không dùng cáp lệch hãng.');
    }

    return {
      rules,
      kb: kbHits.slice(0, 6),
      cases: caseHits.slice(0, 5),
      summary: buildSummary(parsed)
    };
  }

  function buildSummary(p) {
    const bits = [];
    if (p.model) bits.push('Máy: ' + p.model);
    if (p.cpu) bits.push('CPU: ' + p.cpu);
    if (p.gpu) bits.push('GPU: ' + p.gpu);
    if (p.battery) bits.push('Pin: ' + p.battery);
    if (p.temp) bits.push('Nhiệt: ' + p.temp);
    if (p.smart.length) bits.push(p.smart.length + ' mục SMART/health');
    if (p.errors.length) bits.push(p.errors.length + ' cảnh báo/lỗi');
    return bits.join(' · ') || 'Đã đọc ' + p.rawLen + ' ký tự — không nhận ra trường chuẩn, vẫn tra keyword.';
  }

  function openBridge() {
    const m = UI.modal({ title: 'Dán kết quả KuroCheck', cls: 'menu kurocheck', accent: '#9d8bff' });
    h('p', 'gm-p small', 'Dán báo cáo text, JSON hoặc HTML export từ KuroCheck (Windows). Mọi thứ chỉ xử lý trên trình duyệt này — không gửi lên server.', m.body);
    const ta = h('textarea', 'kc-paste', null, m.body);
    ta.rows = 10;
    ta.placeholder = 'Dán toàn bộ báo cáo ở đây...\n\nHỗ trợ: JSON (.json), text key: value, hoặc HTML copy từ export.';
    const out = h('div', 'kc-out', null, m.body);
    btn('Phân tích', 'gbtn primary', () => {
      sfx('click');
      out.textContent = '';
      const p = parseReport(ta.value);
      if (p.error) { UI.toast(p.error, 'bad'); return; }
      const sug = suggest(p);
      h('p', 'kc-disc', DISCLAIMER, out);
      h('p', 'gm-p', sug.summary, out);
      if (sug.rules.length) {
        h('h4', null, 'Gợi ý xử lý (cần xác minh)', out);
        const ul = h('ul', 'kc-list', null, out);
        sug.rules.forEach((r) => h('li', null, r, ul));
      }
      if (sug.kb.length) {
        h('h4', null, 'Khớp Sổ tay kỹ thuật', out);
        sug.kb.forEach(({ it }) => {
          const card = h('div', 'kc-card', null, out);
          h('b', null, (it.brand || '') + ' ' + (it.title || it.id), card);
          h('span', null, it.symptom, card);
          h('span', 'kc-fix', 'Gợi ý sửa: ' + it.fix, card);
        });
      }
      if (sug.cases.length) {
        h('h4', null, 'Ca game tương tự (luyện quy trình)', out);
        sug.cases.forEach(({ c }) => {
          const card = h('div', 'kc-card', null, out);
          h('b', null, c.name, card);
          h('span', null, 'Nguyên nhân thường gặp: ' + c.cause, card);
          const fix = R().FIXES[c.fix];
          if (fix) h('span', 'kc-fix', 'Fix trong game: ' + fix.name, card);
        });
      }
      if (!sug.rules.length && !sug.kb.length && !sug.cases.length) {
        h('p', 'gm-p small', 'Không khớp mục cụ thể — thử dán phần SMART, pin, nhiệt hoặc Event Viewer. Mở Sổ tay kỹ thuật để tra mã đèn/bíp.', out);
      }
      btn('Mở Sổ tay kỹ thuật', 'gbtn small', () => { sfx('click'); if (KG.mg.handbook) KG.mg.handbook(); }, out).type = 'button';
    }, m.foot);
    btn('Đóng', 'gbtn ghost', () => m.close(), m.foot);
  }

  KG.kurocheck = { open: openBridge, parseReport, suggest };
})();