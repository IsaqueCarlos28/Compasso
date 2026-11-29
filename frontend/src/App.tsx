import { RouterProvider, type RouterProviderProps } from 'react-router-dom'
import { SessionProvider } from './app/providers/SessionProvider'
import { SensitiveCooldownProvider } from './app/providers/SensitiveCooldownProvider'
import { router as appRouter } from './app/router'

interface AppProps {
  router?: RouterProviderProps['router']
}

function App({ router = appRouter }: AppProps) {
  return (
    <SessionProvider>
      <SensitiveCooldownProvider>
        <RouterProvider router={router} />
      </SensitiveCooldownProvider>
    </SessionProvider>
  )
}

export default App
