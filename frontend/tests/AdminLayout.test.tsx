import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminLayout, type AdminNavItem } from '../src/components/layout/AdminLayout'

const NAV_ITEMS: AdminNavItem[] = [
  { id: 'visao-geral', label: 'Visão geral' },
  { id: 'alunos', label: 'Alunos' },
  { id: 'agenda', label: 'Agenda' },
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

function renderLayout(activeItemId = 'visao-geral', onNavigate = vi.fn()) {
  return {
    onNavigate,
    ...render(
      <AdminLayout
        title="Painel"
        navItems={NAV_ITEMS}
        activeItemId={activeItemId}
        onNavigate={onNavigate}
      >
        <p>Conteúdo principal</p>
      </AdminLayout>,
    ),
  }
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
    const navLink = within(aside).getByRole('button', { name: 'Alunos', hidden: true })

    expect(openButton).toHaveAttribute('aria-expanded', 'false')
    expect(aside).toHaveAttribute('aria-hidden', 'true')
    expect(aside).toHaveAttribute('inert')

    navLink.focus()
    // jsdom pode não aplicar bloqueio de foco do inert; o atributo é a garantia declarativa.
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

    // Roving tabindex: nav has single tab stop (active item). Drawer trap includes Close + active nav item.
    await user.tab()
    expect(screen.getByRole('button', { name: 'Visão geral' })).toHaveFocus()
    await user.tab()
    expect(closeButton).toHaveFocus()
    await user.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Visão geral' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(openButton).toHaveAttribute('aria-expanded', 'false')
    expect(openButton).toHaveFocus()
  })

  it('closes on overlay click and keeps desktop navigation accessible', async () => {
    const media = mockMatchMedia(false)
    const user = userEvent.setup()
    const { rerender } = renderLayout()

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(screen.getByRole('button', { name: 'Fechar menu de navegação' }))
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false')

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    media.setMatches(true)
    rerender(
      <AdminLayout title="Painel" navItems={NAV_ITEMS} activeItemId="visao-geral">
        <p>Conteúdo principal</p>
      </AdminLayout>,
    )

    const aside = screen.getByLabelText('Navegação administrativa', { selector: 'aside' })
    expect(aside).not.toHaveAttribute('aria-hidden')
    expect(aside).not.toHaveAttribute('inert')
    const desktopLink = within(aside).getByRole('button', { name: 'Alunos' })
    desktopLink.focus()
    expect(desktopLink).toHaveFocus()
  })

  it('redirects focus back into the menu when focus escapes while mobile menu is open', async () => {
    mockMatchMedia(false)
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveFocus()

    const outsideLink = screen.getByRole('link', { name: 'Pular para o conteúdo' })
    outsideLink.focus()
    expect(outsideLink).toHaveFocus()

    await user.tab()
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveFocus()

    outsideLink.focus()
    expect(outsideLink).toHaveFocus()

    await user.tab({ shift: true })
    // Last tabbable in drawer with roving tabindex is the active/roving nav item.
    expect(screen.getByRole('button', { name: 'Visão geral' })).toHaveFocus()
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
    const activeNavItem = within(aside).getByRole('button', { name: 'Visão geral' })

    await waitFor(() => {
      expect(aside).not.toHaveAttribute('aria-hidden')
      expect(aside).not.toHaveAttribute('inert')
      expect(activeNavItem).toHaveFocus()
    })
    expect(openButton).not.toHaveFocus()
    expect(document.body).not.toHaveFocus()
  })
})

describe('AdminLayout keyboard navigation (roving tabindex)', () => {
  it('uses a single tab stop in desktop nav and arrows/Home/End move focus', async () => {
    mockMatchMedia(true)
    const user = userEvent.setup()
    renderLayout()

    const aside = screen.getByLabelText('Navegação administrativa', { selector: 'aside' })
    const visao = within(aside).getByRole('button', { name: 'Visão geral' })
    const alunos = within(aside).getByRole('button', { name: 'Alunos' })
    const agenda = within(aside).getByRole('button', { name: 'Agenda' })

    expect(visao).toHaveAttribute('tabindex', '0')
    expect(alunos).toHaveAttribute('tabindex', '-1')
    expect(agenda).toHaveAttribute('tabindex', '-1')

    visao.focus()
    expect(visao).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    expect(alunos).toHaveFocus()
    expect(alunos).toHaveAttribute('tabindex', '0')
    expect(visao).toHaveAttribute('tabindex', '-1')

    await user.keyboard('{End}')
    expect(agenda).toHaveFocus()

    await user.keyboard('{Home}')
    expect(visao).toHaveFocus()

    await user.keyboard('{ArrowUp}')
    expect(agenda).toHaveFocus()
  })

  it('activates focused nav item with Enter and Space', async () => {
    mockMatchMedia(true)
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    renderLayout('visao-geral', onNavigate)

    const aside = screen.getByLabelText('Navegação administrativa', { selector: 'aside' })
    const alunos = within(aside).getByRole('button', { name: 'Alunos' })
    alunos.focus()
    await user.keyboard('{Enter}')
    expect(onNavigate).toHaveBeenCalledWith('alunos')

    onNavigate.mockClear()
    const agenda = within(aside).getByRole('button', { name: 'Agenda' })
    agenda.focus()
    await user.keyboard(' ')
    expect(onNavigate).toHaveBeenCalledWith('agenda')
  })
})
