import { Link } from 'react-router-dom'
import { DataState, Page } from '../../components/workspace/WorkspaceUi'
import VaultExecutor from './VaultExecutor'
import VaultPicker from './VaultPicker'
import { useVaults } from './useVaults'

// Người thi hành theo từng két
function ExecutorPage() {
  const { query, vaults, selected, select } = useVaults()
  return (
    <Page kicker="Chủ sở hữu" title="Người thi hành">
      <DataState query={query}>
        {() =>
          selected ? (
            <div className="lv-work-stack">
              <VaultPicker vaults={vaults} value={selected.vaultId} onChange={select} />
              <VaultExecutor
                key={selected.vaultId}
                path={`/owner/vaults/${selected.vaultId}`}
                vaultId={selected.vaultId}
                vaultName={selected.name}
                active={selected.status === 'Active'}
              />
            </div>
          ) : (
            <p className="lv-empty">
              Bạn chưa có kho nào. <Link to="/owner/assets">Tạo kho</Link>
            </p>
          )
        }
      </DataState>
    </Page>
  )
}

export default ExecutorPage
