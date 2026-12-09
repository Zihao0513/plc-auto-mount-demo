/**
 * 本地规则引擎 —— 用最朴素的 JS 逻辑模拟 AI 识别能力。
 *
 * 面试讲解要点：
 * 真实项目里这里会换成模型 API / 大模型调用，但「输入契约 → 处理 → 输出契约」
 * 以及「置信度、证据回显、降级逻辑」这些产品设计是不变的，这正是 AI PM 的价值。
 */
import standards from '../data/standards.json' with { type: 'json' }
import aliases from '../data/aliases.json' with { type: 'json' }

// 不同别称类型的置信度（谐音/缩写更容易误判，刻意做区分）
const TYPE_CONFIDENCE = {
  '英文缩写': 0.86,
  '缩写': 0.88,
  '昵称': 0.92,
  '谐音': 0.9,
  '错别字': 0.89
}

/**
 * ① 别名归一：在文本里找别称，映射成标准品牌车系
 * @param {string} text 任意文本（标题 / ASR / 用户手工输入）
 * @returns {Array<{alias,brand,series,type,confidence}>}
 */
export function normalizeText(text = '') {
  const hits = []
  aliases.forEach(a => {
    if (text.includes(a.alias)) {
      hits.push({
        alias: a.alias,
        brand: a.target_brand,
        series: a.target_series,
        type: a.type,
        source: a.source,
        confidence: TYPE_CONFIDENCE[a.type] ?? 0.9
      })
    }
  })
  // 去掉重复标准车系，保留置信度最高的一条
  const best = new Map()
  hits.forEach(h => {
    const key = h.series
    if (!best.has(key) || best.get(key).confidence < h.confidence) best.set(key, h)
  })
  return [...best.values()].sort((x, y) => y.confidence - x.confidence)
}

/**
 * 标准库检索：按品牌/车系关键词查标准项
 * @param {string} kw 关键词
 */
export function searchStandards(kw = '') {
  const q = kw.trim()
  if (!q) return []
  const out = []
  standards.forEach(b => {
    if (b.brand.includes(q)) out.push({ brand: b.brand, series: b.series })
    b.series.forEach(s => {
      if (s.series.includes(q) && !out.some(x => x.brand === b.brand && x.series === s)) {
        out.push({ brand: b.brand, series: s })
      }
    })
  })
  return out
}

/**
 * ② 新车/二手车判定：关键词打分 + 证据回显
 * @param {string} text 内容文本（标题 + ASR + OCR 拼接）
 */
export function detectCondition(text = '') {
  const newWords = ['新车', '上市', '展厅', '落地价', '4S店', '提车', '指导价', '发布', '未上牌']
  const usedWords = ['二手车', '过户', '车龄', '公里', '准新', '检测报告', '二手车行', '二手市场']
  let s = 0
  const evidence = []
  newWords.forEach(w => { if (text.includes(w)) { s++; evidence.push({ word: w, side: '新车' }) } })
  usedWords.forEach(w => { if (text.includes(w)) { s--; evidence.push({ word: w, side: '二手车' }) } })
  const condition = s >= 0 ? '新车' : '二手车'
  return {
    condition,
    score: s,
    confidence: Math.min(0.95, 0.5 + Math.abs(s) * 0.08),
    evidence
  }
}

/**
 * 内容结构化抽取：品牌车系（归一）+ 车况（判定）+ 冲突检测
 * @param {object} content contents.json 的一条
 */
export function extractContent(content) {
  const text = [content.title, content.asr, content.ocr].join(' ')
  const norm = normalizeText(text)
  const cond = detectCondition(text)
  // 冲突：ASR 说新车、画面(OCR)出现二手线索，或反之
  const asrCond = detectCondition(content.asr).condition
  const ocrCond = detectCondition(content.ocr).condition
  const hasConflict = asrCond !== ocrCond
  return {
    id: content.id,
    brand: norm[0]?.brand ?? 'UNKNOWN',
    series: norm[0]?.series ?? 'UNKNOWN',
    aliases: norm,
    condition: cond.condition,
    conditionConfidence: cond.confidence,
    evidence: cond.evidence,
    conflict: hasConflict ? `口播判定「${asrCond}」与画面判定「${ocrCond}」不一致` : null,
    truth: {
      brand: content.true_brand,
      series: content.true_series,
      condition: content.true_condition
    }
  }
}

/**
 * ③ 意向分档：按行为信号加权打分
 * @param {object} signals behaviors.json 的 signals
 */
export function scoreIntent(signals = {}) {
  const detail = [
    { item: '观看时长', value: signals.watch_ratio ?? 0, point: +((signals.watch_ratio ?? 0) * 40).toFixed(1) },
    { item: '评论意向', value: signals.comment_intent ? '有' : '无', point: signals.comment_intent ? 15 : 0 },
    { item: '搜索词', value: (signals.search_words || []).join('、') || '无', point: Math.min(10, (signals.search_words || []).length * 5) },
    { item: '重复观看', value: `${signals.repeat_view ?? 0} 次`, point: Math.min(15, (signals.repeat_view ?? 0) * 3) },
    { item: '用户画像', value: signals.profile_tag ?? '无', point: signals.profile_tag === '汽车兴趣' || signals.profile_tag === '购车意向' ? 10 : 0 }
  ]
  const score = detail.reduce((sum, d) => sum + d.point, 0)
  const level = score >= 60 ? '高' : score >= 35 ? '中' : '低'
  return { score: Math.round(score), level, detail, shouldMount: level === '高' }
}

/**
 * ④ 字段补齐：用户留资 + 选中内容 → 生成可售卖线索
 * 未补齐的字段走 UNKNOWN 降级，不编造。
 */
export function buildLead({ phone, city, content }) {
  const extracted = content ? extractContent(content) : null
  const filled = extracted
    ? { brand: extracted.brand, series: extracted.series, condition: extracted.condition }
    : { brand: 'UNKNOWN', series: 'UNKNOWN', condition: 'UNKNOWN' }
  const fields = [
    { key: 'phone', label: '手机号', value: phone, source: '用户填写' },
    { key: 'city', label: '城市', value: city, source: '用户填写' },
    { key: 'brand', label: '意向品牌', value: filled.brand, source: 'AI 补齐' },
    { key: 'series', label: '意向车系', value: filled.series, source: 'AI 补齐' },
    { key: 'condition', label: '新车/二手', value: filled.condition, source: 'AI 补齐' }
  ]
  const missing = fields.filter(f => !f.value || f.value === 'UNKNOWN').map(f => f.label)
  return {
    fields,
    complete: missing.length === 0,
    missing,
    saleable: missing.length === 0,
    evidence: extracted?.evidence ?? [],
    conflict: extracted?.conflict ?? null,
    sourceContent: content?.id ?? null
  }
}
