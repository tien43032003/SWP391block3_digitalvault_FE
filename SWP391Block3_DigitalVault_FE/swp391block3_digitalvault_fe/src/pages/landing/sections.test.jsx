import { describe, expect, it } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import ProblemSection from './ProblemSection'
import RolesSection from './RolesSection'
import LifecycleSection from './LifecycleSection'
import AuditSection from './AuditSection'
import FaqSection from './FaqSection'
import FinalCta from './FinalCta'

const renderInRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('ProblemSection', () => {
  it('render_Always_ListsThreeProblems', () => {
    render(<ProblemSection motionOff />)

    expect(screen.getByRole('heading', { level: 2, name: /vì sao cần/i })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('heading', { name: /không biết có những gì/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /không vào được/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /không chứng minh được/i })).toBeInTheDocument()
  })

  it('render_Always_DoesNotMakeUpStatistics', () => {
    const { container } = render(<ProblemSection motionOff />)

    expect(container.textContent).not.toMatch(/\d+\s*%/)
  })
})

describe('RolesSection', () => {
  it('render_Always_HasRolesAnchorAndThreeRoleCards', () => {
    const { container } = render(<RolesSection motionOff />)

    expect(container.querySelector('#roles')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Người thực thi' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Người xác minh' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Người thụ hưởng' })).toBeInTheDocument()
  })

  it('render_Always_ShowsBackendRoleNamesAsLabels', () => {
    render(<RolesSection motionOff />)

    ;['Executor', 'Verifier', 'Beneficiary'].forEach((name) => {
      expect(screen.getByText(name)).toBeInTheDocument()
    })
  })
})

describe('LifecycleSection', () => {
  it('render_Always_ListsFiveStatesInOrder', () => {
    const { container } = render(<LifecycleSection motionOff />)

    expect(container.querySelector('#lifecycle')).toBeInTheDocument()
    const items = screen.getAllByRole('listitem')
    expect(items.map((item) => within(item).getByText(/./, { selector: 'b' }).textContent)).toEqual([
      'Bản nháp',
      'Đã nộp',
      'Cần bổ sung',
      'Đã duyệt',
      'Hoàn tất',
    ])
  })

  it('render_Always_LinksToFaq', () => {
    render(<LifecycleSection motionOff />)

    expect(screen.getByRole('link', { name: /câu hỏi thường gặp/i })).toHaveAttribute('href', '#faq')
  })

  it('render_Always_ShowsBigStepNumberOutOfFive', () => {
    const { container } = render(<LifecycleSection motionOff />)

    expect(container.querySelector('.lv-bignum')).toHaveTextContent(/^0[1-5]\s*\/ 05$/)
  })

  it('scroll_SecondStepPassesMiddle_UpdatesBigNumberAndDimsOtherSteps', () => {
    const { container } = render(<LifecycleSection motionOff />)
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
    const tops = [-300, 200, 900, 1300, 1700]
    container.querySelectorAll('.lv-timeline li').forEach((li, i) => {
      li.getBoundingClientRect = () => ({ top: tops[i] })
    })

    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    expect(container.querySelector('.lv-bignum')).toHaveTextContent('02')
    const dimmed = [...container.querySelectorAll('.lv-timeline li')].map((li) => li.classList.contains('lv-dim'))
    expect(dimmed).toEqual([true, false, true, true, true])
  })
})

describe('AuditSection', () => {
  it('render_Always_ShowsSampleLogsLabelledAsExamples', () => {
    const { container } = render(<AuditSection motionOff />)

    expect(container.querySelector('#audit')).toBeInTheDocument()
    expect(screen.getByText(/ví dụ minh hoạ/i)).toBeInTheDocument()
    expect(screen.getAllByText('Success').length).toBeGreaterThan(0)
    expect(screen.getByText('Denied')).toBeInTheDocument()
  })
})

describe('FaqSection', () => {
  it('render_Always_ShowsFiveQuestionsAsDetails', () => {
    const { container } = render(<FaqSection motionOff />)

    expect(container.querySelector('#faq')).toBeInTheDocument()
    expect(container.querySelectorAll('details')).toHaveLength(5)
  })

  it('render_Always_StatesItDoesNotReplaceAWill', () => {
    render(<FaqSection motionOff />)

    expect(screen.getByText(/có thay thế di chúc không/i)).toBeInTheDocument()
    expect(screen.getByText(/không thay thế/i)).toBeInTheDocument()
  })

  it('summary_Click_OpensTheAnswer', async () => {
    const { container } = render(<FaqSection motionOff />)
    const first = container.querySelector('details')
    expect(first).not.toHaveAttribute('open')

    await userEvent.click(first.querySelector('summary'))

    expect(first).toHaveAttribute('open')
  })
})

describe('FinalCta', () => {
  it('render_Always_ShowsRegisterAndLoginLinks', () => {
    renderInRouter(<FinalCta motionOff />)

    expect(screen.getByRole('link', { name: 'Tạo két số miễn phí' })).toHaveAttribute('href', '/register')
    expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/login')
  })
})
