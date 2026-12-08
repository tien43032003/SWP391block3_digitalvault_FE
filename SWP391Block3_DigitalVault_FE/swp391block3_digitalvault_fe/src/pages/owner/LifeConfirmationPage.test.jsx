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

  it('water_Click_PostsAndThanks', async () => {
    render(<LifeConfirmationPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Tưới cây' }))

    expect(workspaceApi.post).toHaveBeenCalledWith('/owner/life-confirmation')
    expect(await screen.findByRole('status')).toHaveTextContent('Cây đã được tưới')
  })
})
