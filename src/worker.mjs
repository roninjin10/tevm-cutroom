import { execute, divergence } from './engine.mjs'
import { dependency, validateRows } from './project.mjs'
self.onmessage = async ({ data: { left, right } }) => {
  try {
    validateRows(right)
    const problem = dependency(right)
    const [a, b] = await Promise.all([execute(left), problem ? null : execute(right)])
    self.postMessage({ a, b, diff: b ? divergence(a, b) : null, error: problem })
  } catch (e) {
    self.postMessage({ error: e.message })
  }
}
