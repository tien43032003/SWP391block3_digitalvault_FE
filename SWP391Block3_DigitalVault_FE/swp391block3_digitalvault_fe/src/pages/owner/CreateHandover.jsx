import VaultHandover from './VaultHandover'
import VaultPicker from './VaultPicker'
import { useVaults } from './useVaults'

// Lập hồ sơ bàn giao: chỉ chọn được két đang hoạt động
function CreateHandover() {
  const { vaults, selected, select } = useVaults()
  const active = vaults?.filter((vault) => vault.status === 'Active') ?? []
  const current = active.find((vault) => vault.vaultId === selected?.vaultId) ?? active[0]
  if (!current) return null

  return (
    <div className="lv-vault-extra">
      <VaultPicker vaults={active} value={current.vaultId} onChange={select} />
      <VaultHandover key={current.vaultId} vaultId={current.vaultId} />
    </div>
  )
}

export default CreateHandover
