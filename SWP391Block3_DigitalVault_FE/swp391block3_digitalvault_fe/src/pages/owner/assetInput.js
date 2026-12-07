export function assetInput(form) {
  return {
    name: form.get('name').trim(),
    type: form.get('type').trim(),
    description: form.get('description').trim() || null,
  }
}
