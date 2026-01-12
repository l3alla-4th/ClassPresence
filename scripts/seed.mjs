#!/usr/bin/env node
import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'

const workspaceRoot = path.resolve(new URL('..', import.meta.url).pathname)
const seedPath = path.join(workspaceRoot, 'scripts/seed-data.json')

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')

const supabaseUrl = process.env.SUPABASE_URL
const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRole) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment')
  process.exit(1)
}

const client = createClient(supabaseUrl, serviceRole)

function pickEntities(target) {
  const allowed = ['users', 'courses', 'sessions']
  const specified = args.filter((arg) => allowed.includes(arg.replace('--', '')))
  return specified.length ? specified.map((s) => s.replace('--', '')) : allowed
}

async function seed() {
  const buffer = await readFile(seedPath, 'utf8')
  const data = JSON.parse(buffer)
  const entities = pickEntities()

  for (const entity of entities) {
    const records = data[entity]
    if (!records?.length) {
      console.warn(`No ${entity} data found in seed file`)
      continue
    }

    console.log(`\nSeeding ${records.length} ${entity} entries...`)
    if (dryRun) {
      console.table(records)
      continue
    }

    const table = entity === 'sessions' ? 'session' : entity
    const { error } = await client.from(table).upsert(records, { onConflict: 'id' })
    if (error) {
      console.error(`Failed to seed ${entity}:`, error.message)
      process.exit(1)
    }
  }

  console.log('\n✔ Seed completed')
}

seed().catch((error) => {
  console.error('Seed script failed', error)
  process.exit(1)
})
