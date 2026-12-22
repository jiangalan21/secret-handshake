/**
 * Stand-in for the network. Calls take a moment and can fail, so the loading
 * and error states are real code paths. "Simulate errors" makes the first try
 * of each call fail and the retry succeed.
 */

let simulating = false
const alreadyFailed = new Set<string>()

export function simulateErrors(on: boolean) {
  simulating = on
  alreadyFailed.clear()
}

async function call(name: string, ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms))
  if (simulating && !alreadyFailed.has(name)) {
    alreadyFailed.add(name)
    throw new Error(`Simulated failure: ${name}`)
  }
}

export const sortInbox = () => call('inbox', 700)

export const sendAnswer = (index: number) => call(`answer ${index}`, 450)
