import { build } from 'vite'
import { createGameServer } from './index.ts'

// The watch script restarts this process on source changes, rebuilding the client too.
await build({ logLevel: 'error' })
const port = Number(process.env.PORT || 4173)
createGameServer().server.listen(port, process.env.HOST || '0.0.0.0', () => {
  console.log('Development server  http://localhost:' + port)
})
