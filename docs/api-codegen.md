# API Type Codegen

## Overview

The backend defines Zod schemas for all API response types. These schemas are:
1. Exported as JSON Schema via `z.toJSONSchema()` (Zod 4 native)
2. Converted to Swift `Codable` structs by a Bun script

This eliminates manual type duplication between backend and iOS, and detects breaking changes at Swift compile time.

## Architecture

```
server/api-schema/*.ts          ← Zod schemas (wire format)
     ↓ bun run generate:schema
shared/api-schemas.json          ← JSON Schema (intermediate, gitignored)
     ↓ bun run generate:swift
ios/MyApp/Generated/APITypes.swift  ← Swift structs (generated, gitignored)
```

## Adding a Response Schema

### 1. Create the Zod schema

Create a file in `server/api-schema/` describing the **wire format** (what the client receives as JSON):

```ts
// server/api-schema/wine.ts
import { z } from 'zod'

export const wineSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  country: z.string(),
  year: z.number().int(),
  price: z.number(),
  createdAt: z.string().datetime(),
})
```

**Key rules:**
- Branded types (`WineId`, `Eur`) → use `z.string()` / `z.number()` (the wire format is the primitive)
- `Date` fields → use `z.string().datetime()` (ISO 8601 on the wire, decoded as `Date` in Swift)
- Optional fields → use `.optional()` (generates `var field: Type?` in Swift)
- Required arrays → use `z.array(...)` (generates `let field: [Type]` in Swift)

### 2. Register in index.ts

```ts
// server/api-schema/index.ts
import { wineSchema } from './wine'

export const schemas = {
  Wine: wineSchema,
} as const
```

The key name (`Wine`) becomes the Swift struct name.

### 3. Generate

```bash
bun run generate
```

This runs both steps:
- `generate:schema` → exports JSON Schema to `shared/api-schemas.json`
- `generate:swift` → generates Swift structs to `ios/MyApp/Generated/APITypes.swift`

### 4. Build iOS

The generated Swift file is automatically picked up by Xcode (via `fileSystemSynchronizedGroups`). Build to verify the types compile correctly.

## Type Mapping

| JSON Schema | Swift |
|------------|-------|
| `{ "type": "string" }` | `String` |
| `{ "type": "string", "format": "date-time" }` | `Date` |
| `{ "type": "number" }` | `Double` |
| `{ "type": "integer" }` | `Int` |
| `{ "type": "boolean" }` | `Bool` |
| `{ "type": "array", "items": T }` | `[T]` |
| `{ "type": "object", "properties": {...} }` | nested struct |
| Property not in `required` | `T?` |
| Object with `id: String` property | adds `Identifiable` |

## Conformance Tests

Add a conformance test to verify schemas match backend types:

```ts
// server/api-schema/conformance.unit.test.ts
import { describe, expect, test } from 'bun:test'
import type { Wine } from '~/domain/wine/types'
import { wineSchema } from './wine'

const throughJson = <T>(value: T): unknown => JSON.parse(JSON.stringify(value))

describe('API schema conformance', () => {
  test('Wine schema validates a serialized Wine', () => {
    const wine: Wine = { /* ... sample data ... */ }
    expect(() => wineSchema.parse(throughJson(wine))).not.toThrow()
  })
})
```

## What Stays Manual

- **Request types** (`UpdateWineRequest`, etc.) — fewer, change less often, stay in iOS code
- **UI-only enums** (`WineColor` with display labels) — contain iOS-specific logic
- **`APIClient.swift`** — the HTTP client doesn't change
- **API endpoint functions** (`WinesAPI.list()`, etc.) — contain business logic (status code handling, etc.)

## Naming Conventions

- Schema keys in `index.ts` should match the Swift struct name the iOS code expects
- If a generated name conflicts with a SwiftUI view (e.g., `WineDetailView`), use a different name in the schema (e.g., `WineDetailData`)
