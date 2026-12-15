import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as workspaceApi from '../../api/workspaceApi'
import LifeConfirmationPage from './LifeConfirmationPage'
import { gardenState } from './garden'

vi.mock('../../api/workspaceApi')

const now = new Date('2026-12-09T00:00:00Z')

describe('gardenState', () => {
  it.each([
    [{ lastConfirmedAliveAt: null }, 0, false],
    [{ lastConfirmedAliveAt: '2026-12-01T00:00:00Z' }, 2, false],
    [{ lastConfirmedAliveAt: '2026-12-01T00:00:00Z', totalCheckIns: 1 }, 1, false],
    [{ lastConfirmedAliveAt: '2026-12-01T00:00:00Z', totalCheckIns: 7 }, 3, false],
    [{ lastConfirmedAliveAt: '2026-12-01T00:00:00Z', totalCheckIns: 12 }, 4, false],
    [{ lastConfirmedAliveAt: '2026-10-01T00:00:00Z' }, 2, true],
    [{ lastConfirmedAliveAt: '2026-12-01T00:00:00Z', nextDueAt: '2026-12-08T00:00:00Z' }, 2, true],
  ])('gardenState_%o_ReturnsStage%iWilted%s', (data, stage, wilted) => {
    expect(gardenState(data, now)).toEqual({ stage, wilted })
  })
})

describe('gardenState khi quá thời gian ân hạn', () => {
  const data = { lastConfirmedAliveAt: '2026-11-01T00:00:00Z', nextDueAt: '2026-12-01T00:00:00Z' }

  it('gardenState_WithinGracePeriod_IsWiltedNotDead', () => {
    expect(gardenState({ ...data, gracePeriodDays: 14 }, now)).toStrictEqual({ stage: 2, wilted: true })
  })

  it('gardenState_PastGracePeriod_IsDead', () => {
    expect(gardenState({ ...data, gracePeriodDays: 7 }, now)).toStrictEqual({ stage: 2, wilted: true, dead: true })
  })
})

describe('Vườn ký ức', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    workspaceApi.get.mockResolvedValue({ ownerId: 1, lastConfirmedAliveAt: null })
    workspaceApi.post.mockResolvedValue({})
  })

  it('render_NeverWatered_InvitesToPlantWithoutMorbidWording', async () => {
    render(<LifeConfirmationPage />)

    expect(await screen.findByRole('img', { name: 'Hạt giống chưa nảy mầm' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Vườn ký ức' })).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/còn sống|sự sống|qua đời/i)
  })

  it('render_PastGracePeriod_ShowsDeadTree', async () => {
    workspaceApi.get.mockResolvedValue({ lastConfirmedAliveAt: '2020-01-01T00:00:00Z', totalCheckIns: 7, gracePeriodDays: 7 })
    render(<LifeConfirmationPage />)

    expect(await screen.findByRole('img', { name: 'Cây chuối lớn đã chết' })).toBeInTheDocument()
    expect(screen.getByText(/Cây đã chết/)).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/còn sống|sự sống|qua đời/i)
  })

  it('replay_Click_GrowsFromSeedToFullThenReturnsToRealState', async () => {
    render(<LifeConfirmationPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Xem quá trình lớn lên' }))

    expect(await screen.findByRole('img', { name: 'Cây chuối trổ buồng' }, { timeout: 8000 })).toBeInTheDocument()
    expect(await screen.findByRole('img', { name: 'Hạt giống chưa nảy mầm' }, { timeout: 8000 })).toBeInTheDocument()
    expect(workspaceApi.post).not.toHaveBeenCalled()
  }, 20000)

  it('render_Page_ShowsSevenGrowthFramesBelowTheTree', async () => {
    render(<LifeConfirmationPage />)

    expect(await screen.findByRole('heading', { name: 'Quá trình lớn lên' })).toBeInTheDocument()
    const names = ['Hạt giống', 'Mầm chuối', 'Cây non', 'Cây lớn', 'Trổ buồng', 'Đang héo', 'Đã chết']
    for (const name of names) expect(screen.getByRole('button', { name: `Xem giai đoạn ${name}` })).toBeInTheDocument()
  })

  it('frame_Click_PreviewsThatStageThenReturnsWithoutWatering', async () => {
    render(<LifeConfirmationPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Xem giai đoạn Trổ buồng' }))
    expect(screen.getByRole('img', { name: 'Cây chuối trổ buồng' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Xem giai đoạn Trổ buồng' })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(screen.getByRole('button', { name: 'Quay lại cây của bạn' }))
    expect(screen.getByRole('img', { name: 'Hạt giống chưa nảy mầm' })).toBeInTheDocument()
    expect(workspaceApi.post).not.toHaveBeenCalled()
  })

  it('render_OneCheckIn_ShowsHowManyMoreUntilNextStage', async () => {
    workspaceApi.get.mockResolvedValue({ lastConfirmedAliveAt: new Date().toISOString(), totalCheckIns: 1 })
    render(<LifeConfirmationPage />)

    expect(await screen.findByText('Còn 2 lần tưới nữa đến giai đoạn “Cây non”.')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Tiến độ đến khi trổ buồng' })).toHaveAttribute('aria-valuenow', '1')
  })

  it('water_Click_PostsAndThanks', async () => {
    render(<LifeConfirmationPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Tưới cây' }))

    expect(workspaceApi.post).toHaveBeenCalledWith('/owner/life-confirmation')
    expect(await screen.findByRole('status')).toHaveTextContent('Cây đã được tưới')
  })
})
