// Register your Zod response schemas here.
// Keys = Swift struct names, values = Zod schemas describing the JSON wire format.
//
// Example:
//   import { wineSchema } from './wine'
//   export const schemas = { Wine: wineSchema } as const
//
// See docs/api-codegen.md for the full guide.

import type { z } from 'zod'

export const schemas: Record<string, z.ZodType> = {} as const
