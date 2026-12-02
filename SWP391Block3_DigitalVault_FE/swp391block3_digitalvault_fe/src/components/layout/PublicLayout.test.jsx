import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useLayoutContext } from '../../hooks/useLayoutContext'
import PublicLayout from './PublicLayout'

// Trang mẫu đọc tuỳ chọn chuyển động từ layout
function Probe() {
  const { motionOff } = useLayoutContext()
  return <p>motion-off:{String(motionOff)}</p>
}

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={['/thu']}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/thu" element={<Probe />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('PublicLayout', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.motion
  })

  it('render_Always_HasHeaderMainAndFooterLandmarksAroundPage', () => {
    renderLayout()

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('motion-off:false')
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('render_Always_MainHasIdForSkipLink', () => {
    renderLayout()

    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
    expect(screen.getByRole('link', { name: /bỏ qua điều hướng/i })).toHaveAttribute('href', '#main')
  })

  it('motionSwitch_Click_UpdatesPageThroughLayoutContext', async () => {
    renderLayout()

    await userEvent.click(screen.getByRole('switch', { name: 'Giảm chuyển động' }))

    expect(screen.getByRole('main')).toHaveTextContent('motion-off:true')
    expect(document.documentElement.dataset.motion).toBe('off')
  })
})

describe('PublicLayout hash navigation', () => {
  it('render_WithHashInUrl_ScrollsToMatchingElement', () => {
    // Trình duyệt xử lý neo trước khi React dựng xong trang nên layout phải tự cuộn tới mục
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    render(
      <MemoryRouter initialEntries={['/thu#muc']}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/thu" element={<section id="muc">Mục</section>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    delete Element.prototype.scrollIntoView
  })
})

describe('useLayoutContext', () => {
  it('useLayoutContext_OutsideLayout_FallsBackToMotionOn', () => {
    render(
      <MemoryRouter>
        <Probe />
      </MemoryRouter>,
    )

    expect(screen.getByText('motion-off:false')).toBeInTheDocument()
  })
})
