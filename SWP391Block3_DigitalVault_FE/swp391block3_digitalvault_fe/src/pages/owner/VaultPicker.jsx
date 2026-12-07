// Ô chọn két dùng ở trang Người thi hành và phần lập hồ sơ bàn giao
function VaultPicker({ vaults, value, onChange }) {
  return (
    <label className="lv-filter">
      <span>Chọn kho</span>
      <select aria-label="Chọn kho" value={value} onChange={(event) => onChange(event.target.value)}>
        {vaults.map((vault) => (
          <option key={vault.vaultId} value={vault.vaultId}>
            {vault.name}
          </option>
        ))}
      </select>
    </label>
  )
}

export default VaultPicker
