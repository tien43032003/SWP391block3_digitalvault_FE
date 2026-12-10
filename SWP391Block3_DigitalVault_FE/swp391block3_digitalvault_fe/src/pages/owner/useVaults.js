import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import * as ownerApi from '../../api/ownerApi'
import { loadAllPages } from '../../components/workspace/workspaceData'
import { useWorkspaceData } from '../../hooks/useWorkspaceData'

const loadVaults = () => loadAllPages(ownerApi.listVaults)

// Danh sách két và két đang chọn (giữ trên URL ?vault= để chuyển trang không mất lựa chọn)
export function useVaults() {
  const [params, setParams] = useSearchParams()
  const query = useWorkspaceData(loadVaults)
  const wanted = Number(params.get('vault'))
  const select = useCallback((vaultId) => setParams({ vault: String(vaultId) }), [setParams])
  const vaults = query.data
  const selected = vaults?.find((vault) => vault.vaultId === wanted) ?? vaults?.[0]
  return { query, vaults, selected, select }
}
