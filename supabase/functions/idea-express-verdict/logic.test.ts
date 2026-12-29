// deno test supabase/functions/idea-express-verdict/
import { extraerVeredicto, leerEntrada, MAX_CHARS } from './logic.ts'

const ok = (c: unknown) => { if (!c) throw new Error('assert') }
const falla = (t: string) => { try { extraerVeredicto(t) } catch { return true } return false }

Deno.test('entrada: exige los 3 textos y respeta el largo', () => {
  const answers = { para_quien: 'b', por_que: 'c' }
  ok(leerEntrada({ idea_text: 'a', answers })?.includes('Idea: a'))
  ok(leerEntrada({ idea_text: 'x'.repeat(MAX_CHARS), answers }))
  ok(!leerEntrada({ idea_text: 'x'.repeat(MAX_CHARS + 1), answers }))
  ok(!leerEntrada({ idea_text: 'a', answers: { para_quien: 'b' } }))
  ok(!leerEntrada({ idea_text: { a: 1 }, answers }))
  ok(!leerEntrada(null))
})

Deno.test('veredicto: acepta los 3 y nunca inventa uno', () => {
  ok(extraerVeredicto('```json\n{"decision":"BUILD","por_que":"x"}\n```').decision === 'BUILD')
  ok(extraerVeredicto('{"decision":"DON’T BUILD","por_que":"x"}').decision === "DON'T BUILD")
  ok(falla(''))
  ok(falla('no sé'))
  ok(falla('{"decision":"MAYBE","por_que":"x"}'))
  ok(falla('{"decision":"BUILD"}'))
})
