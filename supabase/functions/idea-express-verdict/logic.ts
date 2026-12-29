export const MAX_CHARS = 500 // mismo maxLength que el input del landing
const DECISIONS = ['BUILD', 'RETHINK', "DON'T BUILD"]

// Devuelve el mensaje para Claude, o null si la entrada no es válida.
export function leerEntrada(body: any): string | null {
  const campos = [body?.idea_text, body?.answers?.para_quien, body?.answers?.por_que]
  if (!campos.every((c) => typeof c === 'string' && c.trim() && c.length <= MAX_CHARS)) return null
  const [idea, paraQuien, porQue] = campos
  return `Idea: ${idea}\n\nRespuestas:\n- para_quien: ${paraQuien}\n- por_que: ${porQue}`
}

// Tira error si no hay un veredicto legible: nunca se inventa uno.
export function extraerVeredicto(text: string): { decision: string; por_que: string } {
  const parsed = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? text)
  const decision = String(parsed.decision).trim().toUpperCase().replace(/’/g, "'")
  if (!DECISIONS.includes(decision) || typeof parsed.por_que !== 'string' || !parsed.por_que.trim()) {
    throw new Error('Veredicto inválido')
  }
  return { decision, por_que: parsed.por_que }
}
