import '@testing-library/jest-dom/extend-expect'
import { render, screen, userEvent, waitFor, within } from '../utils/tests'
import ProjectFilterBar from '@/components/Project/ProjectFilterBar'

let mockSearchParams = new URLSearchParams('')
const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/projects',
  useSearchParams: () => mockSearchParams,
}))

let mockIsPhone = false
jest.mock('@mantine/hooks', () => ({
  ...jest.requireActual('@mantine/hooks'),
  useMediaQuery: () => mockIsPhone,
}))

const renderBar = (count?: number) =>
  render(
    <ProjectFilterBar
      sortAttributes={[
        { value: 'name', label: 'nombre' },
        { value: 'creationDate', label: 'fecha creación' },
      ]}
      institutions={[
        { value: '1', label: 'UTN' },
        { value: '2', label: 'UBA' },
      ]}
      facilities={[{ value: '5', label: 'Regional Rosario' }]}
      departments={[]}
      interests={[
        { value: '1', label: 'Robótica' },
        { value: '2', label: 'IoT' },
        { value: '3', label: 'Redes' },
      ]}
      count={count}
    />
  )

const lastUrl = () => new URL(mockPush.mock.lastCall[0], 'http://localhost')
const chip = (name: string | RegExp) => screen.getByRole('button', { name })

beforeEach(() => {
  mockSearchParams = new URLSearchParams('')
  mockPush.mockClear()
  mockIsPhone = false
})

describe('ProjectFilterBar on a desktop width', () => {
  it('AC1: shows the chips in a group named "Filtros", in order, and no "Filter" button', () => {
    renderBar()

    const bar = screen.getByRole('group', { name: 'Filtros' })
    expect(bar).toHaveAttribute('data-testid', 'project-filter-bar')
    const chips = within(bar).getAllByTestId('project-filter-chip')
    expect(chips.map((c) => c.textContent)).toEqual([
      'Ordenar: fecha creación ↓',
      'Universidad',
      'Regional',
      'Departamento',
      'Intereses',
      'Tipo',
      'Origen',
      'Más filtros',
    ])
    expect(screen.queryByRole('button', { name: 'Filter' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).toBeNull()
    chips.forEach((c) => expect(c).not.toHaveAttribute('data-active'))
  })

  it('AC2: applies a university through the URL, with the current one checked', async () => {
    mockSearchParams = new URLSearchParams('university=2')
    renderBar()

    await userEvent.click(chip('Universidad: UBA'))
    expect(await screen.findByRole('menuitemradio', { name: 'UBA' })).toHaveAttribute(
      'aria-checked',
      'true'
    )
    expect(
      screen.getAllByTestId('project-filter-option').map((option) => option.textContent)
    ).toEqual(['Todas', 'UTN', 'UBA'])
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'UTN' }))

    expect(lastUrl().searchParams.get('university')).toBe('1')
  })

  it.each([
    ['UBA', '1'],
    ['Todas', null],
  ])(
    'AC2: drops the regional and the department when the university changes to %s',
    async (option, university) => {
      mockSearchParams = new URLSearchParams('university=1&facility=5&department=3&type=Formal')
      renderBar()

      await userEvent.click(chip('Universidad: UTN'))
      await userEvent.click(await screen.findByRole('menuitemradio', { name: option }))

      expect(lastUrl().searchParams.get('university')).toBe(option === 'UBA' ? '2' : university)
      expect(lastUrl().searchParams.has('facility')).toBe(false)
      expect(lastUrl().searchParams.has('department')).toBe(false)
      expect(lastUrl().searchParams.get('type')).toBe('Formal')
    }
  )

  it('AC2: drops the department when the regional changes', async () => {
    mockSearchParams = new URLSearchParams('university=1&facility=5&department=3')
    renderBar()

    await userEvent.click(chip('Regional: Regional Rosario'))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Todas' }))

    expect(lastUrl().search).toBe('?university=1')
  })

  it('AC2: removes the university with "Todas"', async () => {
    mockSearchParams = new URLSearchParams('university=2&generalSearch=redes')
    renderBar()

    await userEvent.click(chip('Universidad: UBA'))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Todas' }))

    expect(lastUrl().searchParams.has('university')).toBe(false)
    expect(lastUrl().searchParams.get('generalSearch')).toBe('redes')
  })

  it('AC2: asks for a university before the regional, and a regional before the department', async () => {
    renderBar()

    await userEvent.click(chip('Regional'))
    expect(
      await screen.findByRole('menuitem', { name: 'Elige una universidad primero' })
    ).toBeDisabled()
    await userEvent.keyboard('{Escape}')

    await userEvent.click(chip('Departamento'))
    expect(
      await screen.findByRole('menuitem', { name: 'Elige una regional primero' })
    ).toBeDisabled()
  })

  it('AC2: sorts by a field and toggles the order', async () => {
    renderBar()

    await userEvent.click(chip('Ordenar: fecha creación ↓'))
    expect(await screen.findByRole('menuitemradio', { name: 'fecha creación' })).toHaveAttribute(
      'aria-checked',
      'true'
    )
    expect(screen.getByRole('menuitemradio', { name: 'Descendente' })).toHaveAttribute(
      'aria-checked',
      'true'
    )
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'nombre' }))
    expect(lastUrl().searchParams.get('sortBy')).toBe('name')

    await userEvent.click(chip('Ordenar: fecha creación ↓'))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Ascendente' }))
    expect(lastUrl().searchParams.get('order')).toBe('ASC')
  })

  it('AC2: shows a sort with no order as ascending, as the API sorts it', () => {
    mockSearchParams = new URLSearchParams('sortBy=name')
    renderBar()

    expect(chip('Ordenar: nombre ↑')).toBeInTheDocument()
  })

  // Mantine's Menu.RadioItem doesn't report a pick of the checked item, so this pins the outcome;
  // the bar's own guard behind it isn't reachable from here
  it('AC2: keeps the order when the current sort field is picked again', async () => {
    renderBar()

    await userEvent.click(chip('Ordenar: fecha creación ↓'))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'fecha creación' }))

    expect(mockPush).not.toHaveBeenCalled()
    expect(chip('Ordenar: fecha creación ↓')).toBeInTheDocument()
  })

  it("AC2: reads as the default sort for a field this visitor can't sort by, and lets them pick it", async () => {
    mockSearchParams = new URLSearchParams('sortBy=requestEnrollmentCount&order=DESC')
    renderBar()

    await userEvent.click(chip('Ordenar: fecha creación ↓'))
    const items = await screen.findAllByRole('menuitemradio', { name: /nombre|fecha creación/ })
    items.forEach((item) => expect(item).toHaveAttribute('aria-checked', 'false'))
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'fecha creación' }))

    expect(lastUrl().searchParams.get('sortBy')).toBe('creationDate')
  })

  it('AC2: keeps every interest checked in a row before the URL catches up', async () => {
    renderBar()

    await userEvent.click(chip('Intereses'))
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Robótica' }))
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'IoT' }))

    expect(lastUrl().searchParams.getAll('interest')).toEqual(['1', '2'])
  })

  it('AC2: checks several interests without closing the menu', async () => {
    mockSearchParams = new URLSearchParams('interest=1')
    renderBar()

    await userEvent.click(chip('Intereses · 1'))
    expect(await screen.findByRole('menuitemcheckbox', { name: 'Robótica' })).toHaveAttribute(
      'aria-checked',
      'true'
    )
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'IoT' }))

    expect(lastUrl().searchParams.getAll('interest')).toEqual(['1', '2'])
    expect(screen.getByRole('menuitemcheckbox', { name: 'Redes' })).toBeInTheDocument()
  })

  it('AC2: filters by type', async () => {
    renderBar()

    await userEvent.click(chip('Tipo'))
    expect(await screen.findByRole('menuitemradio', { name: 'Todos' })).toHaveAttribute(
      'aria-checked',
      'true'
    )
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Informal' }))

    expect(lastUrl().searchParams.get('type')).toBe('Informal')
  })

  it('filters by origin, and shows the one in the URL', async () => {
    const { unmount } = renderBar()
    await userEvent.click(chip('Origen'))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Fuentes públicas' }))
    expect(lastUrl().searchParams.get('origin')).toBe('scraped')
    unmount()

    mockSearchParams = new URLSearchParams('origin=native')
    renderBar()
    expect(chip('Origen: Publicados en Universiteams')).toHaveAttribute('data-active', 'true')
  })

  it('AC2: has "Finalizados o descontinuados" and "Creados desde" under "Más filtros"', async () => {
    renderBar()

    await userEvent.click(chip('Más filtros'))
    expect(await screen.findByRole('textbox', { name: 'Creados desde' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch', { name: 'Finalizados o descontinuados' }))

    expect(lastUrl().searchParams.get('isDown')).toBe('true')
  })

  it('AC3 and AC7: shows the filters of the URL as filled chips with their values', () => {
    mockSearchParams = new URLSearchParams(
      'university=1&facility=5&interest=1&interest=2&type=Formal&isDown=true'
    )
    renderBar()

    for (const name of [
      'Universidad: UTN',
      'Regional: Regional Rosario',
      'Intereses · 2',
      'Tipo: Formal',
      'Más filtros · 1',
    ]) {
      expect(chip(name)).toHaveAttribute('data-active', 'true')
    }
    expect(chip('Departamento')).not.toHaveAttribute('data-active')
  })

  it('AC3: "Limpiar filtros" clears every filter and keeps the search and the sort', async () => {
    mockSearchParams = new URLSearchParams(
      'generalSearch=redes&sortBy=name&order=DESC&university=1&facility=5&department=3' +
        '&interest=1&type=Formal&isDown=true&dateFrom=2024-02-15T03:00:00.000Z'
    )
    renderBar()

    await userEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }))

    expect(lastUrl().pathname).toBe('/projects')
    expect(lastUrl().search).toBe('?generalSearch=redes&sortBy=name&order=DESC')
  })

  it('AC6: opens a chip with the keyboard, moves with the arrows and returns the focus', async () => {
    renderBar()

    await userEvent.tab()
    await userEvent.tab()
    const university = chip('Universidad')
    expect(university).toHaveFocus()
    expect(university).toHaveAttribute('aria-expanded', 'false')

    await userEvent.keyboard('{Enter}')
    expect(university).toHaveAttribute('aria-expanded', 'true')
    const menu = await screen.findByRole('menu')
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() =>
      expect(within(menu).getAllByRole('menuitemradio')).toContain(document.activeElement)
    )

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(university).toHaveFocus())
    expect(university).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('ProjectFilterBar on a phone', () => {
  beforeEach(() => {
    mockIsPhone = true
  })

  it('AC5: shows the "Filtros" chip and one removable chip per applied filter', async () => {
    mockSearchParams = new URLSearchParams('university=1&type=Formal&generalSearch=redes')
    renderBar()

    const bar = screen.getByRole('group', { name: 'Filtros' })
    expect(bar).toHaveAttribute('data-testid', 'project-filter-bar')
    expect(within(bar).getByRole('button', { name: 'Filtros · 2' })).toHaveAttribute(
      'data-active',
      'true'
    )
    expect(
      within(bar).getByRole('button', { name: 'Quitar filtro Universidad: UTN' })
    ).toBeVisible()
    await userEvent.click(within(bar).getByRole('button', { name: 'Quitar filtro Tipo: Formal' }))

    expect(lastUrl().search).toBe('?university=1&generalSearch=redes')
  })

  it('AC5: removing the university chip drops the regional and the department too', async () => {
    mockSearchParams = new URLSearchParams('university=1&facility=5&department=3&type=Formal')
    renderBar()

    await userEvent.click(chip('Quitar filtro Universidad: UTN'))

    expect(lastUrl().search).toBe('?type=Formal')
  })

  it('AC5: shows a plain "Filtros" chip when no filter is applied', () => {
    renderBar()

    expect(chip('Filtros')).not.toHaveAttribute('data-active')
    expect(screen.queryByRole('button', { name: /^Quitar filtro/ })).toBeNull()
  })

  it('AC5: opens a sheet with every filter as a field, and "Ver N proyectos" closes it', async () => {
    renderBar(12)

    await userEvent.click(chip('Filtros'))
    const sheet = await screen.findByRole('dialog', { name: 'Filtros' })
    for (const name of [
      'Ordenar por',
      'Universidad',
      'Regional',
      'Departamento',
      'Intereses',
      'Tipo',
      'Origen',
      'Finalizados o descontinuados',
      'Creados desde',
    ]) {
      // A select's options list carries its label too; the field comes first
      expect(within(sheet).getAllByLabelText(name)[0]).toBeInstanceOf(HTMLInputElement)
    }

    await userEvent.click(within(sheet).getByRole('button', { name: 'Ver 12 proyectos' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Filtros' })).toBeNull())
  })

  it('AC5: says "Sin resultados" when nothing matches, and "Limpiar" clears the filters', async () => {
    mockSearchParams = new URLSearchParams('type=Formal&sortBy=name')
    renderBar(0)

    await userEvent.click(chip('Filtros · 1'))
    const sheet = await screen.findByRole('dialog', { name: 'Filtros' })
    expect(within(sheet).getByRole('button', { name: 'Sin resultados' })).toBeInTheDocument()
    await userEvent.click(within(sheet).getByRole('button', { name: 'Limpiar' }))

    expect(lastUrl().search).toBe('?sortBy=name')
  })
})
