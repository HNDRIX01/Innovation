// npm start: serves the demo on this computer only.
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.mjs'
import { channelsFrom } from './channels.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const port = Number(process.env.PORT || 4173)

if (!existsSync(join(dist, 'index.html'))) {
  console.error('La page n’est pas encore construite. Lancez d’abord : npm run build')
  process.exit(1)
}
const settings = join(root, '.env')
if (existsSync(settings)) process.loadEnvFile(settings)

const channels = channelsFrom(process.env)
const limit = Math.min(20, Math.max(1, Number(process.env.MAX_MESSAGES) || 5))
const server = createApp({ dist, channels, limit, log: (line) => console.log(line) })
server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `Le port ${port} est déjà utilisé : la démo tourne peut-être dans une autre fenêtre.` : error.message)
  process.exit(1)
})
server.listen(port, '127.0.0.1', () => {
  console.log(`Wasla : http://127.0.0.1:${port}/`)
  const names = channels.map((c) => (c.id === 'sms' ? 'SMS' : 'e-mail'))
  console.log(names.length
    ? `Envoi réel possible : ${names.join(' et ')}, ${limit} messages au plus. À activer dans la barre du haut.`
    : 'Codes simulés. Pour un envoi réel, voir « Envoyer un vrai code » dans README.md.')
})
