// Quan hệ của người đồng sở hữu với chủ tài sản; mã khớp với cột Relationship ở BE
export const RELATIONSHIPS = [
  ['Spouse', 'Vợ/Chồng'],
  ['Child', 'Con'],
  ['Parent', 'Cha/Mẹ'],
  ['Sibling', 'Anh/Chị/Em'],
  ['Grandparent', 'Ông/Bà'],
  ['Grandchild', 'Cháu nội/ngoại'],
  ['GreatGrandparent', 'Cụ'],
  ['UncleAunt', 'Cô/Dì/Chú/Bác/Cậu'],
  ['NieceNephew', 'Cháu họ'],
  ['Other', 'Người ngoài gia đình'],
]

export function relationshipLabel(value) {
  return RELATIONSHIPS.find(([code]) => code === value)?.[1] ?? 'Người ngoài gia đình'
}
