export type ValidationError = {
    validationErrors?: Partial<Record<string, {msg: string}>>
}