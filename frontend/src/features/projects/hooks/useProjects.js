import { useEffect, useState } from 'react'

import { getProjects } from '../services/projectService'

export function useProjects(locale) {
  const [result, setResult] = useState({
    locale: null,
    projects: [],
    status: 'loading',
    error: '',
  })

  useEffect(() => {
    const controller = new AbortController()
    getProjects(locale, controller.signal)
      .then((projects) => setResult({
        locale,
        projects,
        status: 'success',
        error: '',
      }))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setResult({
            locale,
            projects: [],
            status: 'error',
            error: 'Unable to load projects. Please try again later.',
          })
        }
      })

    return () => controller.abort()
  }, [locale])

  const isCurrentLocale = result.locale === locale
  return {
    projects: isCurrentLocale ? result.projects : [],
    isLoading: !isCurrentLocale || result.status === 'loading',
    error: isCurrentLocale ? result.error : '',
  }
}
