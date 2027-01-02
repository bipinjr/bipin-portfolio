/** An expected refusal. `code` is turned into words on the page, in the reader's language. */
export class Fail extends Error {
  constructor(public status: number, public code: string) {
    super(code)
  }
}
export const need = <T>(v: T | null | undefined | false, code = 'not_found', status = 404): T => {
  if (v === null || v === undefined || v === false) throw new Fail(status, code)
  return v
}
// Replaced in tests, so no check ever touches the internet.
export const outside = { fetch: ((...a) => fetch(...a)) as typeof fetch, recheckMs: 20_000 }
