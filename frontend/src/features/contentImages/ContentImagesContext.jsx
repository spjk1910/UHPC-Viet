import { createContext, useContext } from 'react'

export const ContentImagesContext = createContext({
  images: {},
  isLoading: true,
})

export function useContentImages() {
  return useContext(ContentImagesContext)
}
