import { RouterProvider, type RouterProviderProps } from 'react-router-dom'
import { SessionProvider } from './app/providers/SessionProvider'
import { router as appRouter } from './app/router'

interface AppProps {
  router?: RouterProviderProps['router']
}

function App({ router = appRouter }: AppProps) {
  return (
    <SessionProvider>
      <RouterProvider router={router} />
    </SessionProvider>
  )
}

export default App
