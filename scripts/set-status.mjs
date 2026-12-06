#!/usr/bin/env node
// Cập nhật status.json của Kuro PC World qua GitHub contents API (GET lấy sha -> PUT nội dung base64 mới).
// Cần Node 18+ và biến môi trường GITHUB_TOKEN (quyền "Contents: Read and write" cho repo).
//
// Ví dụ:
//   GITHUB_TOKEN=ghp_xxx node scripts/set-status.mjs --agent kuro --state working --zone repair \
//     --task "Sửa laptop khách" --log "Nhận máy mới về bàn sửa chữa"

import { fileURLToPath } from 'node:url';

export const ZONES = ['repair', 'sales', 'studio', 'office', 'cafe', 'rest'];
const STATES = ['working', 'idle', 'thinking', 'done'];
const AGENT_NAMES = { kuro: 'Kuro-chan', yuki: 'Yuki' };
const LOG_LIMIT = 20;

function usage(code) {
  console.log(`Dùng: node scripts/set-status.mjs --agent <kuro|yuki> --state <${STATES.join('|')}> [tùy chọn]

Bắt buộc:
  --agent   id nhân vật (kuro | yuki | id khác)
  --state   ${STATES.join(' | ')}

Tùy chọn:
  --zone    ${ZONES.join(' | ')}   (mặc định: giữ nguyên; idle => cafe; chưa có => office)
  --task    nội dung công việc hiển thị trong bong bóng thoại
  --log     thêm một dòng vào nhật ký (mặc định: dùng --task nếu có; --no-log để bỏ qua)
  --no-log  không ghi nhật ký
  --name    tên hiển thị của nhân vật
  --repo    owner/name (mặc định: $GITHUB_REPOSITORY hoặc yuujipham-boop/kuro_PC_World)
  --branch  nhánh (mặc định: main)
  --path    đường dẫn file (mặc định: status.json)
  --dry-run chỉ in JSON mới, không commit
  --help    hiển thị trợ giúp

Biến môi trường: GITHUB_TOKEN (bắt buộc), GITHUB_API_URL (mặc định https://api.github.com)`);
  process.exit(code);
}

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    const key = a.slice(2);
    if (['dry-run', 'no-log', 'help'].includes(key)) { out[key] = true; continue; }
    const val = argv[++i];
    if (val === undefined) throw new Error(`Thiếu giá trị cho --${key}`);
    out[key] = val;
  }
  return out;
}

export function saigonIso(date = new Date()) {
  const d = new Date(date.getTime() + 7 * 3600e3);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}+07:00`;
}

export function applyUpdate(status, opts, now = new Date()) {
  const at = saigonIso(now);
  const next = status && typeof status === 'object' ? status : {};
  next.agents = next.agents || {};
  next.log = Array.isArray(next.log) ? next.log : [];
  const prev = next.agents[opts.agent] || {};
  const zone = opts.zone || (opts.state === 'idle' ? 'cafe' : prev.zone) || 'office';
  next.agents[opts.agent] = {
    name: opts.name || prev.name || AGENT_NAMES[opts.agent] || opts.agent,
    state: opts.state,
    zone,
    task: opts.task !== undefined ? opts.task : prev.task || '',
    updated_at: at
  };
  next.updated_at = at;
  const logText = opts.log !== undefined ? opts.log : opts['no-log'] ? '' : opts.task || '';
  if (logText) next.log.push({ at, agent: opts.agent, text: logText });
  next.log = next.log.slice(-LOG_LIMIT);
  return next;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) usage(0);
  if (!args.agent || !args.state) usage(1);
  if (!STATES.includes(args.state)) throw new Error(`state không hợp lệ: ${args.state} (chọn: ${STATES.join(', ')})`);
  if (args.zone && !ZONES.includes(args.zone)) throw new Error(`zone không hợp lệ: ${args.zone} (chọn: ${ZONES.join(', ')})`);

  const token = process.env.GITHUB_TOKEN;
  if (!token && !args['dry-run']) throw new Error('Thiếu biến môi trường GITHUB_TOKEN');
  const repo = args.repo || process.env.GITHUB_REPOSITORY || 'yuujipham-boop/kuro_PC_World';
  const branch = args.branch || 'main';
  const path = args.path || 'status.json';
  const api = (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/$/, '');
  const url = `${api}/repos/${repo}/contents/${path}`;
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'kuro-pc-world-set-status'
  };

  for (let attempt = 1; attempt <= 4; attempt++) {
    // 1) GET: lấy sha + nội dung hiện tại
    const getRes = await fetch(`${url}?ref=${encodeURIComponent(branch)}&t=${Date.now()}`, { headers });
    let sha;
    let current = {};
    if (getRes.status === 200) {
      const file = await getRes.json();
      sha = file.sha;
      current = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
    } else if (getRes.status !== 404) {
      throw new Error(`GET ${path} lỗi ${getRes.status}: ${await getRes.text()}`);
    }

    // 2) sửa nội dung
    const updated = applyUpdate(current, args);
    const text = JSON.stringify(updated, null, 2) + '\n';
    if (args['dry-run']) { process.stdout.write(text); return; }

    // 3) PUT: commit nội dung base64 mới kèm sha
    const body = {
      message: `status: ${args.agent} ${args.state}${args.task ? ' - ' + args.task : ''}`.slice(0, 200),
      content: Buffer.from(text, 'utf8').toString('base64'),
      branch
    };
    if (sha) body.sha = sha;
    const putRes = await fetch(url, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (putRes.ok) {
      const r = await putRes.json();
      console.log(`Đã cập nhật ${path} (${args.agent}: ${args.state}/${updated.agents[args.agent].zone}) - commit ${(r.commit && r.commit.sha || '').slice(0, 7)}`);
      return;
    }
    if ((putRes.status === 409 || putRes.status === 422) && attempt < 4) {
      console.error(`sha đã đổi (HTTP ${putRes.status}), thử lại lần ${attempt + 1}...`);
      await new Promise((r) => setTimeout(r, 500 * attempt));
      continue;
    }
    throw new Error(`PUT ${path} lỗi ${putRes.status}: ${await putRes.text()}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => { console.error('Lỗi:', e.message); process.exit(1); });
}
