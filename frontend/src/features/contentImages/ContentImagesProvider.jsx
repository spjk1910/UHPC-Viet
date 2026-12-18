import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ContentImagesContext } from './ContentImagesContext'
import { getWebsiteContentImages } from './contentImagesService'

function ContentImagesProvider({ children }) {
  const { t } = useTranslation()
  const [images, setImages] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getWebsiteContentImages(controller.signal)
      .then((result) => {
        setImages(Object.fromEntries(
          result.map((image) => [image.imageKey, image.imageUrl]),
        ))
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setHasError(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [])

  return (
    <ContentImagesContext.Provider value={{ images, isLoading }}>
      {hasError && (
        <p role="alert" className="bg-red-50 px-4 py-2 text-center text-sm text-red-700">
          {t('websiteImages.loadError')}
        </p>
      )}
      {children}
    </ContentImagesContext.Provider>
  )
}

export default ContentImagesProvider
