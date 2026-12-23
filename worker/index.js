// প্রথমটি দ্রুত; সেটি দেরি করলে বা ব্যর্থ হলে পরেরটি
const MODELS = ['@cf/google/gemma-4-26b-a4b-it', '@cf/zai-org/glm-4.7-flash']
const WAIT = 30000
const MAX_STEPS = 12

const RULES = {
  public: 'You are the assistant on a school\'s public website. Answer only about the school using the DATA below. You have no access to internal records (students, staff, marks, attendance, payments, accounts). If asked about them, or about anything not in DATA, say you cannot share it and suggest logging in to the portal or contacting the office.',
  private: 'You are a personal assistant for a student or guardian. DATA holds only the signed-in user\'s own information plus public school information. Answer in detail from DATA. If asked about any other person or ID, say you can only discuss the signed-in user\'s own information.',
  staff: 'You are the assistant for a school staff member, who is allowed to see every dataset listed in DATA. For any question about records, call the query tool; never guess or reuse old numbers. Every name, ID and number in your answer must come from a tool result you just received; if you need two datasets, call both before answering. Give complete, detailed answers with names, IDs, class, section, amounts and dates. Say the total number matched. List people one per line, compactly (name, ID, class-section, and only the value asked about). If there are more rows than you received, list those and tell the user the full list is below. If the data needed is not in any dataset, say this panel has no access to it. Questions may be written in Bangla using English letters.',
}

const TOOL = { type: 'function', function: {
  name: 'query',
  description: 'Search school records. Returns matched count, numeric sums and rows.',
  parameters: { type: 'object', required: ['dataset'], properties: {
    dataset: { type: 'string' },
    filters: { type: 'array', items: { type: 'object', required: ['field', 'value'], properties: { field: { type: 'string' }, op: { type: 'string', enum: ['eq', 'ne', 'contains', 'gt', 'gte', 'lt', 'lte'] }, value: { type: 'string' } } } },
    search: { type: 'string', description: 'free text across all fields, e.g. a person name or ID' },
    groupBy: { type: 'string', description: 'field to get counts and sums per value' },
    sort: { type: 'string' }, desc: { type: 'boolean' }, limit: { type: 'integer' },
    date: { type: 'string', description: 'YYYY-MM-DD for attendance, default today' },
    exam: { type: 'string', description: 'exam id for results' },
    from: { type: 'string', description: 'YYYY-MM-DD start for attendanceHistory and staffAttendance' },
    to: { type: 'string', description: 'YYYY-MM-DD end, default today' },
  } },
} }

const clip = (v, n) => String(v ?? '').slice(0, n)

async function run(env, input) {
  for (const model of MODELS) {
    let timer
    try {
      const out = await Promise.race([env.AI.run(model, input), new Promise((_, no) => { timer = setTimeout(() => no(new Error('slow')), WAIT) })])
      const msg = out?.choices?.[0]?.message
      const calls = (msg?.tool_calls ?? out?.tool_calls ?? []).map((c, i) => {
        const raw = c.function?.arguments ?? c.arguments ?? {}
        let args = raw
        if (typeof raw === 'string') try { args = JSON.parse(raw) } catch { args = {} }
        return { id: c.id || `call_${Date.now()}_${i}`, args }
      })
      if (calls.length && input.tools) return { calls }
      const answer = msg?.content ?? out?.response
      if (answer) return { answer: answer.trim() }
    } catch (e) {
      console.error(model, e.message)
    } finally {
      clearTimeout(timer)
    }
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || ''
    if (!env.ALLOWED_ORIGINS.split(',').includes(origin)) return new Response('Forbidden', { status: 403 })
    const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' }
    const reply = (body, status = 200) => Response.json(body, { status, headers: cors })
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors })
    if (request.method !== 'POST') return reply({ error: 'method' }, 405)

    let body
    try { body = await request.json() } catch { return reply({ error: 'json' }, 400) }
    const { mode, context, messages, steps = [], lang } = body ?? {}
    if (!RULES[mode] || typeof context !== 'string' || context.length > 12000 || !Array.isArray(messages) || !messages.length || !Array.isArray(steps) || steps.length > MAX_STEPS) return reply({ error: 'input' }, 400)

    const history = messages.slice(-8).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: clip(m.content, 1500) }))
    // টুলের ধাপ শুধু স্টাফ মোডে
    const tools = mode === 'staff' ? steps.map((s) => (s.role === 'tool'
      ? { role: 'tool', tool_call_id: clip(s.tool_call_id, 80), content: clip(s.content, 6000) }
      : { role: 'assistant', content: '', tool_calls: (s.calls ?? []).slice(0, 4).map((c) => ({ id: clip(c.id, 80), type: 'function', function: { name: 'query', arguments: clip(JSON.stringify(c.args), 1000) } })) })) : []
    const system = `${RULES[mode]}\nNever invent facts. Plain text without markdown; use new lines and "- " for lists. Reply in the language of the user's question; if unclear use ${lang === 'en' ? 'English' : 'Bangla'}.\n\nDATA:\n${context}`
    const input = { messages: [{ role: 'system', content: system }, ...history, ...tools], max_completion_tokens: 1400, temperature: 0.2, chat_template_kwargs: { enable_thinking: false } }
    // শেষ ধাপে টুল না দিয়ে উত্তর দিতে বাধ্য করা হয়
    if (mode === 'staff' && steps.length < MAX_STEPS - 4) {
      input.tools = [TOOL]
      // প্রথম ধাপে ডাটা না খুঁজে উত্তর দিতে দেওয়া হয় না, না হলে মডেল নাম-সংখ্যা বানাতে পারে
      if (!steps.length) input.tool_choice = 'required'
    }
    const out = await run(env, input)
    return out ? reply(out) : reply({ error: 'ai' }, 502)
  },
}
