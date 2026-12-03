import { RouterProvider, type RouterProviderProps } from 'react-router-dom'
import { SessionProvider } from './app/providers/SessionProvider'
import { SensitiveCooldownProvider } from './app/providers/SensitiveCooldownProvider'
import { router as appRouter } from './app/router'
import { ThemeProvider } from './theme/useTheme'

interface AppProps {
  router?: RouterProviderProps['router']
}

function App({ router = appRouter }: AppProps) {
  return (
    <ThemeProvider>
      <SessionProvider>
        <SensitiveCooldownProvider>
          <RouterProvider router={router} />
        </SensitiveCooldownProvider>
      </SessionProvider>
    </ThemeProvider>
  )
}

export default App
