import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { closeVault, createAsset, createVault, getAsset, getVault, listAssets, listVaults, revokeAsset, updateAsset, updateVault } from './ownerApi'

// Origin của trang giả lập trong jsdom (khai báo ở vite.config.js)
const ORIGIN = 'http://localhost:5000'
const server = setupServer()

const vault = { vaultId: 3, name: 'Két gia đình', description: 'Tài sản chung', status: 'Active' }

describe('ownerApi vaults', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())

  it('listVaults_Defaults_RequestsFirstPageOfTwentyAndReturnsPageDto', async () => {
    let query = null
    server.use(
      http.get(`${ORIGIN}/api/owner/vaults`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({ page: 1, pageSize: 20, items: [vault] })
      }),
    )

    const result = await listVaults()

    expect(query.get('page')).toBe('1')
    expect(query.get('pageSize')).toBe('20')
    expect(result).toEqual({ page: 1, pageSize: 20, items: [vault] })
  })

  it('listVaults_WithPage_SendsRequestedPage', async () => {
    let query = null
    server.use(
      http.get(`${ORIGIN}/api/owner/vaults`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({ page: 3, pageSize: 10, items: [] })
      }),
    )

    await listVaults({ page: 3, pageSize: 10 })

    expect(query.get('page')).toBe('3')
    expect(query.get('pageSize')).toBe('10')
  })

  it('createVault_AnyCall_PostsNameAndDescriptionAndReturnsCreatedVault', async () => {
    let body = null
    server.use(
      http.post(`${ORIGIN}/api/owner/vaults`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(vault, { status: 201 })
      }),
    )

    const result = await createVault({ name: 'Két gia đình', description: 'Tài sản chung' })

    expect(body).toEqual({ name: 'Két gia đình', description: 'Tài sản chung' })
    expect(result).toEqual(vault)
  })

  it('createVault_SubscriptionExpired403_RejectsWithStatusAndErrorCode', async () => {
    server.use(
      http.post(`${ORIGIN}/api/owner/vaults`, () =>
        HttpResponse.json({ status: 403, detail: 'x', code: 'SUBSCRIPTION_EXPIRED' }, { status: 403 }),
      ),
    )

    await expect(createVault({ name: 'A' })).rejects.toMatchObject({
      status: 403,
      response: { data: { code: 'SUBSCRIPTION_EXPIRED' } },
    })
  })

  it('updateVault_AnyCall_PutsNameAndDescriptionToTheVaultUrl', async () => {
    let body = null
    server.use(
      http.put(`${ORIGIN}/api/owner/vaults/3`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ ...vault, name: 'Tên mới' })
      }),
    )

    const result = await updateVault(3, { name: 'Tên mới', description: null })

    expect(body).toEqual({ name: 'Tên mới', description: null })
    expect(result.name).toBe('Tên mới')
  })

  it('closeVault_AnyCall_PostsToCloseEndpointAndResolvesOnNoContent', async () => {
    let called = false
    server.use(
      http.post(`${ORIGIN}/api/owner/vaults/3/close`, () => {
        called = true
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await expect(closeVault(3)).resolves.toBeUndefined()

    expect(called).toBe(true)
  })

  it('closeVault_NotFound404_RejectsWithStatus', async () => {
    server.use(http.post(`${ORIGIN}/api/owner/vaults/9/close`, () => new HttpResponse(null, { status: 404 })))

    await expect(closeVault(9)).rejects.toMatchObject({ status: 404 })
  })
})

const asset = { assetId: 7, name: 'Sổ tiết kiệm', type: 'Bank', description: null, status: 'Active', documents: [] }

describe('ownerApi assets', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())

  it('listAssets_Defaults_RequestsFirstPageOfTwentyWithoutVaultFilter', async () => {
    let query = null
    server.use(
      http.get(`${ORIGIN}/api/owner/assets`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({ page: 1, pageSize: 20, items: [asset] })
      }),
    )

    const result = await listAssets()

    expect(query.get('page')).toBe('1')
    expect(query.get('pageSize')).toBe('20')
    expect(query.has('vaultId')).toBe(false)
    expect(result.items).toEqual([asset])
  })

  it('listAssets_WithVaultId_SendsVaultFilterAndPage', async () => {
    let query = null
    server.use(
      http.get(`${ORIGIN}/api/owner/assets`, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({ page: 2, pageSize: 20, items: [] })
      }),
    )

    await listAssets({ vaultId: 3, page: 2 })

    expect(query.get('vaultId')).toBe('3')
    expect(query.get('page')).toBe('2')
  })

  it('getAsset_WithId_ReturnsAssetDto', async () => {
    server.use(http.get(`${ORIGIN}/api/owner/assets/7`, () => HttpResponse.json(asset)))

    expect(await getAsset(7)).toEqual(asset)
  })

  it('createAsset_AnyCall_PostsExactlyFourFieldsAndReturnsAsset', async () => {
    let body = null
    server.use(
      http.post(`${ORIGIN}/api/owner/assets`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(asset, { status: 201 })
      }),
    )

    const result = await createAsset({ vaultId: 3, name: 'Sổ tiết kiệm', type: 'Bank', description: '' })

    expect(body).toEqual({ vaultId: 3, name: 'Sổ tiết kiệm', type: 'Bank', description: '' })
    expect(result).toEqual(asset)
  })
})

describe('ownerApi asset changes and vault detail', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())

  it('getVault_WithId_ReturnsVaultDto', async () => {
    server.use(http.get(`${ORIGIN}/api/owner/vaults/3`, () => HttpResponse.json(vault)))

    expect(await getVault(3)).toEqual(vault)
  })

  it('updateAsset_AnyCall_PutsOnlyNameTypeDescription', async () => {
    let body = null
    server.use(
      http.put(`${ORIGIN}/api/owner/assets/7`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(asset)
      }),
    )

    const result = await updateAsset(7, { vaultId: 3, name: 'A', type: 'Bank', description: null })

    expect(body).toEqual({ name: 'A', type: 'Bank', description: null })
    expect(result).toEqual(asset)
  })

  it('revokeAsset_AnyCall_PostsToRevokeEndpoint', async () => {
    let called = false
    server.use(
      http.post(`${ORIGIN}/api/owner/assets/7/revoke`, () => {
        called = true
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await revokeAsset(7)

    expect(called).toBe(true)
  })
})
