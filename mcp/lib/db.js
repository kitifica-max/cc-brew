// supabase-js necesita Node 22+ (WebSocket nativo): ver NODE_VERSION en los netlify.toml.
// Si solo cambia NODE_VERSION, Netlify reutiliza las funciones ya subidas con el Node anterior;
// este archivo va en todos los paquetes, así que editarlo las vuelve a crear.
import { createClient } from '@supabase/supabase-js'

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY')
}

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  { auth: { persistSession: false } }
)
