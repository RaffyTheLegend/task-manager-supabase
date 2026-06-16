// Centralized, sanitized access to the public Supabase env vars.
//
// Some tooling (e.g. setting env vars through certain shells/CLIs) can prepend
// a UTF-8 BOM (U+FEFF) or stray whitespace to a value. If that ends up in the
// Supabase key, the browser rejects the request header with:
//   "String contains non ISO-8859-1 code point"
// Stripping a leading BOM and trimming makes the client resilient to that.
function clean(value: string | undefined): string {
  let v = value ?? ''
  if (v.charCodeAt(0) === 0xfeff) {
    v = v.slice(1)
  }
  return v.trim()
}

// Note: reference `process.env.NEXT_PUBLIC_*` directly so Next.js inlines it.
export const SUPABASE_URL = clean(process.env.NEXT_PUBLIC_SUPABASE_URL)
export const SUPABASE_ANON_KEY = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
