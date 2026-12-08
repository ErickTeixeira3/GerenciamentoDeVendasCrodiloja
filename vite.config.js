import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { lerAmbiente, motivoParaBloquear } from './src/plataforma/config/ambiente.js'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // F0-T04: falha já no terminal se faltar variável do modo ou se o servidor local
  // (dev ou preview) for usar o projeto de produção. O app repete a checagem no navegador.
  const ambiente = lerAmbiente({ ...loadEnv(mode, process.cwd(), 'VITE_'), MODE: mode })
  const motivo = motivoParaBloquear({ ambiente, desenvolvimento: command === 'serve', hostname: '' })
  if (motivo) throw new Error(motivo)

  return {
    plugins: [react()],
  }
})
