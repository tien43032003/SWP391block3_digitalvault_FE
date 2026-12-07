// Tính toán cho trang danh mục tài sản
export const pad2 = (value) => String(value).padStart(2, '0')
export const assetCode = (asset) => `AST-${String(asset.assetId).padStart(4, '0')}`

export function buildStats(assets) {
  const people = new Set(assets.flatMap((asset) => asset.beneficiaries.map((person) => person.beneficiaryId)))
  const documents = assets.flatMap((asset) => asset.documents ?? [])
  return {
    total: assets.length,
    beneficiaries: people.size,
    documented: assets.filter((asset) => asset.documents?.length).length,
    encryptedPercent: documents.length
      ? Math.round((documents.filter((doc) => doc.isEncrypted).length * 100) / documents.length)
      : null,
  }
}

export function typeTabs(assets) {
  const counts = new Map()
  for (const asset of assets) counts.set(asset.type, (counts.get(asset.type) ?? 0) + 1)
  return [['', 'Tất cả', assets.length], ...[...counts].map(([type, count]) => [type, type, count])]
}

export function filterAssets(assets, query, type) {
  const needle = query.trim().toLocaleLowerCase('vi')
  return assets.filter((asset) => {
    if (type && asset.type !== type) return false
    if (!needle) return true
    const text = [asset.name, asset.description, ...asset.beneficiaries.map((person) => person.fullName)]
    return text.join(' ').toLocaleLowerCase('vi').includes(needle)
  })
}
