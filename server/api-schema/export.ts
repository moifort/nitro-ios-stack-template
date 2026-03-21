import { z } from 'zod'
import { schemas } from './index'

const jsonSchemas = Object.fromEntries(
  Object.entries(schemas).map(([name, schema]) => [name, z.toJSONSchema(schema)]),
)

const output = JSON.stringify(jsonSchemas, null, 2)
await Bun.write('shared/api-schemas.json', output)

process.stdout.write(
  `Exported ${Object.keys(jsonSchemas).length} schemas to shared/api-schemas.json\n`,
)
