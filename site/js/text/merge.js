// Puts { 'parts.eye.frog.k': 'text' } into the big object of words, without a new object for what is there already.
export const merge = (all, more) => { for (const [path, v] of Object.entries(more)) { const keys = path.split('.'), last = keys.pop(); let o = all; for (const k of keys) o = o[k] ??= {}; o[last] = v; } return all; };
