export async function getProjects(locale, signal) {
  const response = await fetch(`/api/projects?locale=${encodeURIComponent(locale)}`, { signal })
  if (!response.ok) throw new Error('Unable to load projects')
  const projects = await response.json()
  if (!Array.isArray(projects)) throw new Error('Unable to load projects')
  return projects
}
