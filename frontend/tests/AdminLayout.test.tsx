import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminLayout, type AdminNavSection } from '../src/components/layout/AdminLayout'
import { ThemeProvider } from '../src/theme/useTheme'

const NAV_SECTIONS: AdminNavSection[] = [
  { id: 'principal', items: [{ id: 'inicio', label: 'Início', to: '/app' }] },
  {
    id: 'aulas',
    label: 'Aulas',
    items: [
      { id: 'agenda', label: 'Agenda', to: '/agenda' },
      { id: 'modalidades', label: 'Modalidades', to: '/app/aulas/modalidades' },
    ],
  },
  {
    id: 'gestao',
    items: [
      { id: 'alunos', label: 'Alunos', to: '/app/alunos' },
      { id: 'financeiro', label: 'Financeiro', to: '/app/financeiro' },
    ],
  },
]

function mockMatchMedia(matches: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const mql = {
    matches,
    media: '(min-width: 1024px)',
    onchange: null,
    addEventListener: (_: 'change', listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener)
    },
    removeEventListener: (_: 'change', listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener)
    },
    dispatchEvent: () => true,
  } as unknown as MediaQueryList

  vi.stubGlobal('matchMedia', vi.fn().mockImplementation(() => mql))
  return {
    setMatches(next: boolean) {
      ;(mql as unknown as { matches: boolean }).matches = next
      const event = { matches: next, media: mql.media } as MediaQueryListEvent
      listeners.forEach((listener) => listener(event))
    },
  }
}

function renderLayout(initialPath = '/app') {
  return render(
    <ThemeProvider initialTheme="claro">
      <MemoryRouter initialEntries={[initialPath]}>
        <AdminLayout
          title="Painel"
          navSections={NAV_SECTIONS}
          footerContent={
            <div>
              <a href="/politica-privacidade">Política de Privacidade</a>
              <button type="button">Sair</button>
            </div>
          }
        >
          <p>Conteúdo principal</p>
        </AdminLayout>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('AdminLayout mobile navigation', () => {
  it('starts closed, hides nav from focus, and toggles aria-expanded', async () => {
    mockMatchMedia(false)
    const user = userEvent.setup()
    renderLayout()

    const openButton = screen.getByRole('button', { name: 'Menu' })
    const aside = screen.getByLabelText('Navegação administrativa', { selector: 'aside' })
    const navLink = within(aside).getByRole('link', { name: 'Alunos', hidden: true })

    expect(openButton).toHaveAttribute('aria-expanded', 'false')
    expect(aside).toHaveAttribute('aria-hidden', 'true')
    expect(aside).toHaveAttribute('inert')

    navLink.focus()
    if (document.activeElement === navLink) {
      expect(aside).toHaveAttribute('inert')
    } else {
      expect(navLink).not.toHaveFocus()
    }

    await user.click(openButton)
    expect(openButton).toHaveAttribute('aria-expanded', 'true')
    expect(aside).not.toHaveAttribute('aria-hidden')
    expect(aside).not.toHaveAttribute('inert')
  })

  it('moves focus into menu, traps Tab to drawer focusables, and closes on Escape returning focus', async () => {
    mockMatchMedia(false)
    const user = userEvent.setup()
    renderLayout()

    const openButton = screen.getByRole('button', { name: 'Menu' })
    await user.click(openButton)

    const closeButton = screen.getByRole('button', { name: 'Fechar menu' })
    expect(closeButton).toHaveFocus()

    await user.tab()
    expect(screen.getByRole('link', { name: 'Início' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: 'Agenda' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: 'Alunos' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: 'Política de Privacidade' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Sair' })).toHaveFocus()
    await user.tab()
    expect(closeButton).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(openButton).toHaveAttribute('aria-expanded', 'false')
    expect(openButton).toHaveFocus()
  })

  it('closes on overlay click and keeps desktop navigation accessible', async () => {
    const media = mockMatchMedia(false)
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(screen.getByRole('button', { name: 'Fechar menu de navegação' }))
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false')

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    media.setMatches(true)

    const aside = screen.getByLabelText('Navegação administrativa', { selector: 'aside' })
    await waitFor(() => {
      expect(aside).not.toHaveAttribute('aria-hidden')
      expect(aside).not.toHaveAttribute('inert')
    })
    const desktopLink = within(aside).getByRole('link', { name: 'Alunos' })
    desktopLink.focus()
    expect(desktopLink).toHaveFocus()
  })

  it('moves focus to visible desktop navigation when breakpoint closes an open mobile menu', async () => {
    const media = mockMatchMedia(false)
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    const closeButton = screen.getByRole('button', { name: 'Fechar menu' })
    expect(closeButton).toHaveFocus()

    media.setMatches(true)

    const aside = screen.getByLabelText('Navegação administrativa', { selector: 'aside' })
    const openButton = screen.getByRole('button', { name: 'Menu', hidden: true })
    const activeNavItem = within(aside).getByRole('link', { name: 'Início' })

    await waitFor(() => {
      expect(aside).not.toHaveAttribute('aria-hidden')
      expect(aside).not.toHaveAttribute('inert')
      expect(activeNavItem).toHaveFocus()
    })
    expect(openButton).not.toHaveFocus()
    expect(document.body).not.toHaveFocus()
  })
})

describe('AdminLayout keyboard navigation (sectioned roving tabindex)', () => {
  it('uses Tab between sections and arrows/Home/End inside a section', async () => {
    mockMatchMedia(true)
    const user = userEvent.setup()
    renderLayout()

    const aside = screen.getByLabelText('Navegação administrativa', { selector: 'aside' })
    const inicio = within(aside).getByRole('link', { name: 'Início' })
    const agenda = within(aside).getByRole('link', { name: 'Agenda' })
    const modalidades = within(aside).getByRole('link', { name: 'Modalidades' })
    const alunos = within(aside).getByRole('link', { name: 'Alunos' })
    const financeiro = within(aside).getByRole('link', { name: 'Financeiro' })

    expect(inicio).toHaveAttribute('tabindex', '0')
    expect(agenda).toHaveAttribute('tabindex', '0')
    expect(modalidades).toHaveAttribute('tabindex', '-1')
    expect(alunos).toHaveAttribute('tabindex', '0')

    inicio.focus()
    expect(inicio).toHaveFocus()

    await user.tab()
    expect(agenda).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    expect(modalidades).toHaveFocus()
    expect(modalidades).toHaveAttribute('tabindex', '0')
    expect(agenda).toHaveAttribute('tabindex', '-1')

    await user.keyboard('{Home}')
    expect(agenda).toHaveFocus()

    await user.keyboard('{End}')
    expect(modalidades).toHaveFocus()

    await user.tab()
    expect(alunos).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    expect(financeiro).toHaveFocus()
  })
})
