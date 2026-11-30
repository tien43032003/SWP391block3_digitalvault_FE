import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('render_RootPath_ShowsProjectName', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: /digital vault/i })).toBeInTheDocument()
  })

  it('render_UnknownPath_ShowsNotFoundMessage', () => {
    render(
      <MemoryRouter initialEntries={['/khong-ton-tai']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByText(/không tìm thấy trang/i)).toBeInTheDocument()
  })
})
