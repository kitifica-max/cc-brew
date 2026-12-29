import { extraerVeredicto, leerEntrada } from './logic.ts'

const ALLOWED_ORIGINS = ['https://ccbrew.kitifica.com']

function buildCorsHeaders(origin: string | null) {
  return {
    'Access-Control-Allow-Origin': origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'content-type',
    'Vary': 'Origin',
  }
}

const VERDICT_PROMPT = `Sos CC Brew, un evaluador implacable de ideas de negocio — técnico, sin rodeos, no un cheerleader.
Te doy una idea y 3 respuestas cortas de quien la tiene. Dame un veredicto EXPRESS, lo más breve posible:

- decision: "BUILD", "RETHINK", o "DON'T BUILD"
- por_que: 1-2 frases directas, en español, explicando la decisión. Nada de rodeos.

Respondé ÚNICAMENTE con el JSON, sin markdown ni texto alrededor: {"decision": "...", "por_que": "..."}`

// Topes diarios: cada consulta la paga nuestra cuenta de Anthropic.
const VISITOR_CAP = Number(Deno.env.get('EXPRESS_VISITOR_CAP')) || 10
const DAILY_CAP = Number(Deno.env.get('EXPRESS_DAILY_CAP')) || 500

// Hash de IP + día + secreto: cuenta por visitante sin guardar la IP.
async function visitorHash(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'sin-ip'
  const day = new Date().toISOString().slice(0, 10)
  const bytes = new TextEncoder().encode(`${ip}|${day}|${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`)
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
}

async function tomarCupo(req: Request): Promise<string> {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/cc_brew_express_take`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_visitor: await visitorHash(req), p_visitor_cap: VISITOR_CAP, p_daily_cap: DAILY_CAP }),
  })
  if (!res.ok) throw new Error(`cupo: HTTP ${res.status}`)
  return await res.json()
}

// Sin auth: check express gratis, sin cuenta ni pago — solo un funnel hacia la evaluación completa.
Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req.headers.get('Origin'))
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const fail = (error: string, status: number) => Response.json({ error }, { status, headers: corsHeaders })

  const contenido = leerEntrada(await req.json().catch(() => null))
  if (!contenido) return fail('Faltan datos o el texto es muy largo', 400)

  try {
    // Falla cerrado: sin contador no se gasta.
    const cupo = await tomarCupo(req)
    if (cupo === 'visitor') return fail('Llegaste al límite de Check Express por hoy. Volvé mañana o hacé la evaluación completa.', 429)
    if (cupo !== 'ok') return fail('Check Express llegó a su límite de hoy. Volvé mañana o hacé la evaluación completa.', 429)

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 200,
        system: VERDICT_PROMPT,
        messages: [{ role: 'user', content: contenido }],
      }),
    })
    if (!res.ok) throw new Error(`Anthropic: HTTP ${res.status}`)

    const data = await res.json()
    return Response.json(extraerVeredicto(data?.content?.[0]?.text ?? ''), { headers: corsHeaders })
  } catch (err) {
    // Solo el tipo de error: el texto del modelo puede citar la idea del usuario.
    console.error('idea-express-verdict:', err instanceof SyntaxError ? 'respuesta no parseable' : (err as Error).message)
    return fail('No se pudo generar el veredicto', 502)
  }
})
