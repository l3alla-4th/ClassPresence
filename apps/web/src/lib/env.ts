import { z } from 'zod'

const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(5),
  VITE_SUPABASE_PROJECT_ID: z.string().min(5),
  VITE_SUPABASE_EDGE_FUNCTION: z.string().min(3),
  VITE_PYTHON_BACKEND_URL: z.string().url(),
})

export const env = envSchema.parse(import.meta.env)

export type Env = typeof env
