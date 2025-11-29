// Types that are shared between supabase-js and postgrest-js

export type HeadersInit =
  | FetchHeaders
  | Record<string, string>
  | [string, string][]

export interface FetchHeaders {
  append(name: string, value: string): void
  set(name: string, value: string): void
  get(name: string): string | null
  has(name: string): boolean
  forEach?(callback: (value: string, name: string) => void): void
}

export interface FetchResponse {
  ok: boolean
  status: number
  statusText: string
  headers: FetchHeaders
  text(): Promise<string>
}

export interface FetchRequestInit {
  method?: string
  headers?: HeadersInit
  body?: unknown
  signal?: AbortSignal
}

export type Fetch = (input: string | URL, init?: FetchRequestInit) => Promise<FetchResponse>

export type GenericRelationship = {
  foreignKeyName: string
  columns: string[]
  isOneToOne?: boolean
  referencedRelation: string
  referencedColumns: string[]
}

export type GenericTable = {
  Row: Record<string, unknown>
  Insert: Record<string, unknown>
  Update: Record<string, unknown>
  Relationships: GenericRelationship[]
}

export type GenericUpdatableView = {
  Row: Record<string, unknown>
  Insert: Record<string, unknown>
  Update: Record<string, unknown>
  Relationships: GenericRelationship[]
}

export type GenericNonUpdatableView = {
  Row: Record<string, unknown>
  Relationships: GenericRelationship[]
}

export type GenericView = GenericUpdatableView | GenericNonUpdatableView

export type GenericSetofOption = {
  isSetofReturn?: boolean | undefined
  isOneToOne?: boolean | undefined
  isNotNullable?: boolean | undefined
  to: string
  from: string
}

export type GenericFunction = {
  Args: Record<string, unknown> | never
  Returns: unknown
  SetofOptions?: GenericSetofOption
}

export type GenericSchema = {
  Tables: Record<string, GenericTable>
  Views: Record<string, GenericView>
  Functions: Record<string, GenericFunction>
}

export type ClientServerOptions = {
  PostgrestVersion?: string
}
