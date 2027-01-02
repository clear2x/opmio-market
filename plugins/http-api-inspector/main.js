// 接口调试与文档生成 — opmio API v4 插件脚本入口
// 异步 HTTP/HTTPS 请求、JSON Schema 字段推断、一键生成 Markdown API 文档与画布数据模型图。

import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

const STORAGE_KEY = 'http_api_inspector_v1';

const FALLBACK = {
  surface: 'surface',
  surface2: 'surface',
  foreground: 'foreground',
  muted: 'muted_foreground',
  border: 'border',
  accent: 'accent',
  success: 'accent',
  danger: 'destructive',
};

export const PRESET_ENDPOINTS = [
  { id: 'market-index', name: 'opmio 市场索引', method: 'GET', url: 'https://market.opmio.app/index.json' },
  { id: 'market-kits', name: 'opmio 场景套件', method: 'GET', url: 'https://market.opmio.app/kits.json' },
  { id: 'github-repo', name: 'GitHub 仓库元数据', method: 'GET', url: 'https://api.github.com/repos/clear2x/opmio-market' },
  { id: 'httpbin-get', name: 'HTTPBin 回显测试', method: 'GET', url: 'https://httpbin.org/get' },
];

function parse(raw) {
  try {
    return JSON.parse(raw || '{}') || {};
  } catch (_) {
    return {};
  }
}

function call(name, ...args) {
  try {
    const fn = opmio[name];
    return typeof fn === 'function' ? fn(...args) : '';
  } catch (_) {
    return '';
  }
}

function valueType(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return `array<${v.length > 0 ? valueType(v[0]) : 'any'}>`;
  return typeof v;
}

function sampleText(v) {
  if (v === null) return 'null';
  if (typeof v === 'string') return v.length > 28 ? `${v.slice(0, 28)}…` : v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return `[共 ${v.length} 项]`;
  if (typeof v === 'object') return `{${Object.keys(v).slice(0, 3).join(', ')}}`;
  return String(v);
}

/** 从 JSON 响应体推断顶层字段清单（最多 20 条，便于生成文档表与画布模型）。 */
export function inferJsonFields(bodyText) {
  let data;
  try {
    data = JSON.parse(String(bodyText || ''));
  } catch (_) {
    return { isJson: false, fields: [], pretty: String(bodyText || '').slice(0, 600) };
  }
  const target = Array.isArray(data) ? (data[0] && typeof data[0] === 'object' ? data[0] : { items: data }) : data;
  const fields = [];
  if (target && typeof target === 'object') {
    for (const [key, val] of Object.entries(target).slice(0, 20)) {
      fields.push({ key, type: valueType(val), sample: sampleText(val) });
    }
  }
  return {
    isJson: true,
    fields,
    pretty: JSON.stringify(data, null, 2).slice(0, 1200),
  };
}

/** 生成标准 Markdown REST API 接口文档块。 */
export function buildApiMarkdownDoc(endpoint, response, inferred) {
  const lines = [
    `## 接口文档：${endpoint.name}`,
    '',
    `- **请求**：\`${endpoint.method} ${endpoint.url}\``,
    `- **响应状态**：\`HTTP ${response.status} ${response.status_text || ''}\`（耗时 ${response.elapsedMs} ms）`,
    '',
  ];
  if (inferred.isJson && inferred.fields.length > 0) {
    lines.push('### 响应字段说明', '', '| 字段名 | 推断类型 | 示例值 |', '| --- | --- | --- |');
    for (const f of inferred.fields) {
      lines.push(`| \`${f.key}\` | \`${f.type}\` | ${String(f.sample).replaceAll('|', '\\|')} |`);
    }
    lines.push('');
  }
  lines.push('### 响应示例', '', '```json', inferred.pretty, '```', '');
  return lines.join('\n');
}

/** 将接口与响应字段转为画布实体卡片与连线。 */
export function buildApiDiagramOps(endpoint, inferred) {
  const ops = [
    {
      AddNode: {
        key: 'ep',
        text: `${endpoint.method} ${endpoint.name}\n${endpoint.url.replace(/^https?:\/\//, '').slice(0, 42)}`,
        rect: { x: 40, y: 120, w: 240, h: 72 },
        shape: { rounded_rectangle: { radius: 10 } },
        fill: { r: 0.91, g: 0.96, b: 1.0, a: 1 },
        stroke: { color: { r: 0.03, g: 0.57, b: 0.70, a: 1 }, width: 2 },
      },
    },
  ];
  const fields = inferred.fields.slice(0, 8);
  const summaryLines = fields.map((f) => `• ${f.key}: ${f.type}`);
  ops.push({
    AddNode: {
      key: 'res',
      text: `JSON 响应结构（${fields.length} 字段）\n${summaryLines.join('\n') || '原始文本响应'}`,
      rect: { x: 360, y: 60, w: 260, h: Math.max(96, 48 + fields.length * 20) },
      shape: { rounded_rectangle: { radius: 10 } },
      fill: { r: 0.93, g: 0.99, b: 0.95, a: 1 },
      stroke: { color: { r: 0.06, g: 0.58, b: 0.38, a: 1 }, width: 1.8 },
    },
  });
  ops.push({ AddEdge: { from_key: 'ep', to_key: 'res', label: '200 JSON', arrow: 'classic' } });
  return { ApplyOps: { ops } };
}

export default class HttpApiInspectorPanel extends View {
  init() {
    this.endpoints = PRESET_ENDPOINTS.slice();
    this.selectedId = PRESET_ENDPOINTS[0].id;
    this.loading = false;
    this.lastResponse = null;
    this.lastInferred = null;
    this.status = '';
    this.loaded = false;

    try {
      if (!opmio.isGranted('storage')) opmio.requestPermission('storage', '读取自定义调试接口清单');
    } catch (_) {}
    this.loadCustomEndpoints();
  }

  async loadCustomEndpoints() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const res = parse(await call('storageGet', STORAGE_KEY));
      if (res.ok && res.data && Array.isArray(res.data.customEndpoints)) {
        const extras = res.data.customEndpoints.filter((e) => e && e.url && e.name);
        this.endpoints = [...PRESET_ENDPOINTS, ...extras];
      }
    } catch (_) {}
  }

  currentEndpoint() {
    return this.endpoints.find((e) => e.id === this.selectedId) || this.endpoints[0];
  }

  async sendRequest(cx) {
    const ep = this.currentEndpoint();
    try {
      if (!opmio.isGranted('network')) {
        opmio.requestPermission('network', `请求 ${ep.url} 以检测响应并生成接口文档`);
      }
      this.loading = true;
      this.status = `正在请求 ${ep.url} …`;
      cx.notify();
      const t0 = Date.now();
      const raw = await call(
        'netFetch',
        JSON.stringify({
          url: ep.url,
          method: ep.method || 'GET',
          headers: { Accept: 'application/json', 'User-Agent': 'opmio-api-inspector/1.0' },
          timeout_ms: 10000,
        }),
      );
      const elapsedMs = Date.now() - t0;
      const res = parse(raw);
      this.loading = false;
      if (res.ok && res.data) {
        this.lastResponse = { ...res.data, elapsedMs };
        this.lastInferred = inferJsonFields(res.data.body);
        this.status = `HTTP ${res.data.status} · 耗时 ${elapsedMs} ms · 解析到 ${this.lastInferred.fields.length} 个字段`;
        call('notify', `接口返回 HTTP ${res.data.status}`, 'info');
      } else {
        this.status = res.error || '请求失败：请检查网络权限与目标地址';
      }
    } catch (_) {
      this.loading = false;
      this.status = '发起请求失败';
    }
    cx.notify();
  }

  insertDoc(cx) {
    if (!this.lastResponse || !this.lastInferred) return;
    try {
      if (!opmio.isGranted('write_markdown')) opmio.requestPermission('write_markdown', '将生成的接口文档表追加到当前 Markdown');
      const md = buildApiMarkdownDoc(this.currentEndpoint(), this.lastResponse, this.lastInferred);
      const res = parse(call('insertMarkdown', `\n${md}`));
      this.status = res.ok ? '已把 Markdown 接口文档追加到正文！' : (res.error || '请先打开 Markdown 文档并授予写入权限');
    } catch (_) {}
    cx.notify();
  }

  copyDoc(cx) {
    if (!this.lastResponse || !this.lastInferred) return;
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '复制 Markdown 接口文档到剪贴板');
      const md = buildApiMarkdownDoc(this.currentEndpoint(), this.lastResponse, this.lastInferred);
      const res = parse(call('writeClipboard', md));
      this.status = res.ok ? '已复制 Markdown 接口文档到剪贴板' : '请先允许剪贴板权限';
    } catch (_) {}
    cx.notify();
  }

  spawnSchema(cx) {
    if (!this.lastInferred) return;
    for (const perm of ['add_nodes', 'add_edges']) {
      try {
        if (!opmio.isGranted(perm)) opmio.requestPermission(perm, '在画布生成接口与响应数据模型卡片');
      } catch (_) {}
    }
    const res = parse(call('request', JSON.stringify(buildApiDiagramOps(this.currentEndpoint(), this.lastInferred))));
    this.status = res.OpsApplied ? '已在画布生成接口数据模型图（支持 ⌘Z 撤销）' : '请切换到「图表画布」并授予建点/连线权限';
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const ep = this.currentEndpoint();

    const btn = (id, label, onClick, primary = false) =>
      div()
        .id(id)
        .px(9)
        .py(4)
        .rounded(6)
        .cursor_pointer()
        .bg(primary ? c('accent') : c('surface2'))
        .border_1()
        .border_color(primary ? c('accent') : c('border'))
        .text_size(12)
        .font_weight(primary ? 600 : 400)
        .text_color(primary ? c('surface') : c('foreground'))
        .on_click((_, cx) => onClick(cx))
        .child(label);

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(div().text_size(14).font_weight(600).child('接口调试与文档生成'))
      .child(
        h_flex()
          .gap(6)
          .flex_wrap()
          .children(
            this.endpoints.map((item) =>
              btn(`ep-${item.id}`, item.name, (cx) => {
                this.selectedId = item.id;
                cx.notify();
              }, item.id === ep.id),
            ),
          ),
      )
      .child(
        div()
          .p(8)
          .rounded(6)
          .bg(c('surface2'))
          .border_1()
          .border_color(c('border'))
          .text_size(12)
          .child(`${ep.method}  ${ep.url}`),
      )
      .child(
        h_flex()
          .gap(6)
          .flex_wrap()
          .child(btn('send', this.loading ? '请求中…' : '发送请求', (cx) => this.sendRequest(cx), true))
          .children(
            this.lastResponse
              ? [
                  btn('ins-doc', '插 Markdown 文档', (cx) => this.insertDoc(cx)),
                  btn('cp-doc', '复制接口文档', (cx) => this.copyDoc(cx)),
                  btn('to-diag', '画布生模型图', (cx) => this.spawnSchema(cx)),
                ]
              : [],
          ),
      );

    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));

    if (this.lastInferred) {
      root.child(
        v_flex()
          .gap(6)
          .p(10)
          .rounded(8)
          .bg(c('surface2'))
          .border_1()
          .border_color(c('border'))
          .child(div().text_size(12).font_weight(600).text_color(c('muted')).child(`字段推断（${this.lastInferred.fields.length} 项）`))
          .children(
            this.lastInferred.fields.length === 0
              ? [div().text_size(12).child(this.lastInferred.pretty.slice(0, 320))]
              : this.lastInferred.fields.slice(0, 10).map((f) =>
                  h_flex()
                    .justify_between()
                    .gap(8)
                    .child(div().text_size(12).font_weight(600).child(`${f.key} : ${f.type}`))
                    .child(div().text_size(11).text_color(c('muted')).child(f.sample)),
                ),
          ),
      );
    }

    return root;
  }
}
