export async function getWebsiteContentImages(signal) {
  const response = await fetch('/api/content-images', { signal })
  if (!response.ok) throw new Error('Unable to load website images')
  const images = await response.json()
  if (!Array.isArray(images)) throw new Error('Unable to load website images')
  return images
}
