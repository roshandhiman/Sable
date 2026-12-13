import dotenv from 'dotenv'
import { SarvamAIClient } from 'sarvamai'

dotenv.config({ path: new URL('./.env', import.meta.url), quiet: true })

async function main() {
  const apiSubscriptionKey = process.env.SARVAM_API_KEY
  if (!apiSubscriptionKey) throw new Error('Missing key')

  const client = new SarvamAIClient({ apiSubscriptionKey })
  const response = await client.chat.completionsV2({
    model: 'sarvam-105b-conversations',
    messages: [{ role: 'user', content: 'What is the capital of India? Answer in one sentence.' }],
    max_tokens: 48
  }, { maxRetries: 0, timeoutInSeconds: 30 })

  const reply = response.choices?.[0]?.message?.content?.trim()
  if (!reply) throw new Error('Empty reply')
  console.log(reply)
}

main().catch(error => {
  const status = Number.isInteger(error.statusCode) ? ' (HTTP ' + error.statusCode + ')' : ''
  console.error('Sarvam chat call failed' + status + '.')
  process.exitCode = 1
})
