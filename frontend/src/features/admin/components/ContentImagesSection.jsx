import { useEffect, useState } from 'react'

import ImagePlaceholder from '../../../shared/components/ImagePlaceholder/ImagePlaceholder'
import {
  deleteContentImage,
  getAdminContentImages,
  uploadContentImage,
} from '../services/adminService'

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

const IMAGE_GROUPS = [
  {
    key: 'hero-section',
    title: 'HeroSection',
    sections: [
      { key: 'homepage', title: 'Homepage', imageKeys: ['home-hero'] },
      { key: 'about-us', title: 'AboutUs', imageKeys: ['about-hero'] },
      { key: 'product', title: 'Product', imageKeys: ['products-hero'] },
      { key: 'project', title: 'Project', imageKeys: ['projects-hero'] },
      { key: 'contact', title: 'Contact', imageKeys: ['contact-hero'] },
    ],
  },
  {
    key: 'product-type',
    title: 'ProductType',
    sections: [
      { key: 'spacer', title: 'spacer', imageKeys: ['category-spacer'] },
      { key: 'panel', title: 'panel', imageKeys: ['category-panel'] },
      { key: 'furniture', title: 'furniture', imageKeys: ['category-furniture'] },
      { key: 'material', title: 'material', imageKeys: ['category-concrete-material'] },
      {
        key: 'custom',
        title: 'custom',
        imageKeys: ['category-other'],
      },
    ],
  },
  {
    key: 'other',
    title: 'Other',
    sections: [
      { key: 'logo', title: 'logo', imageKeys: ['brand-logo'] },
      { key: 'about-us', title: 'aboutus', imageKeys: ['about-company', 'home-story'] },
      { key: 'capabilities', title: 'capabilities', imageKeys: ['about-capabilities'] },
    ],
  },
]

function ContentImagesSection() {
  const [images, setImages] = useState([])
  const [selectedFiles, setSelectedFiles] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [busyKey, setBusyKey] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const groupedImages = IMAGE_GROUPS.map((group) => ({
    ...group,
    sections: group.sections.map((section) => ({
      ...section,
      images: images.filter((image) => section.imageKeys.includes(image.imageKey)),
    })),
  }))

  useEffect(() => {
    let active = true
    getAdminContentImages()
      .then((result) => {
        if (active) setImages(result)
      })
      .catch(() => {
        if (active) setError('Không thể tải ảnh website. Vui lòng thử lại.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  function selectFile(imageKey, event) {
    const file = event.target.files?.[0] ?? null
    setError('')
    setNotice('')
    if (file && !IMAGE_TYPES.has(file.type)) {
      setError('Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.')
      setSelectedFiles((current) => ({ ...current, [imageKey]: null }))
      event.target.value = ''
      return
    }
    if (file && file.size > 10 * 1024 * 1024) {
      setError('Dung lượng ảnh không được vượt quá 10 MB.')
      setSelectedFiles((current) => ({ ...current, [imageKey]: null }))
      event.target.value = ''
      return
    }
    setSelectedFiles((current) => ({ ...current, [imageKey]: file }))
  }

  async function handleUpload(imageKey) {
    const file = selectedFiles[imageKey]
    if (!file) {
      setError('Chọn một ảnh trước khi tải lên.')
      return
    }

    setBusyKey(imageKey)
    setError('')
    setNotice('')
    try {
      const updatedImage = await uploadContentImage(imageKey, file)
      setImages((current) => current.map((image) => (
        image.imageKey === imageKey ? updatedImage : image
      )))
      setSelectedFiles((current) => {
        const next = { ...current }
        delete next[imageKey]
        return next
      })
      setNotice(`Đã cập nhật ảnh: ${updatedImage.displayName}.`)
    } catch (requestError) {
      setError(requestError.message || 'Không thể tải ảnh lên. Vui lòng thử lại.')
    } finally {
      setBusyKey('')
    }
  }

  async function handleDelete(image) {
    if (!window.confirm(`Xóa ảnh "${image.displayName}" khỏi website?`)) return

    setBusyKey(image.imageKey)
    setError('')
    setNotice('')
    try {
      await deleteContentImage(image.imageKey)
      setImages((current) => current.map((item) => (
        item.imageKey === image.imageKey ? { ...item, imageUrl: null } : item
      )))
      setSelectedFiles((current) => {
        const next = { ...current }
        delete next[image.imageKey]
        return next
      })
      setNotice(`Đã xóa ảnh: ${image.displayName}.`)
    } catch (requestError) {
      setError(requestError.message || 'Không thể xóa ảnh. Vui lòng thử lại.')
    } finally {
      setBusyKey('')
    }
  }

  return (
    <section>
      <div>
        <h2 className="text-xl font-bold">Ảnh website</h2>
        <p className="mt-2 text-sm text-concrete">
          Tải ảnh lên để thay nội dung hình ảnh đang dùng trên website. Ảnh được lưu trên máy chủ.
        </p>
      </div>

      {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-5 break-all rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-700">{notice}</p>}
      <p className="mt-3 text-sm text-concrete">
        Mỗi ảnh được quản lý riêng theo nhóm HeroSection, ProductType hoặc Other.
      </p>

      {isLoading ? (
        <p className="mt-6 text-concrete">Đang tải ảnh website...</p>
      ) : images.length === 0 ? (
        <p className="mt-6 rounded-xl bg-white p-5 text-concrete">Không có vị trí ảnh website.</p>
      ) : (
        <div className="mt-5 space-y-10">
          {groupedImages.map((group) => (
            <section key={group.key}>
              <h3 className="border-b border-gray-200 pb-2 text-xl font-bold">{group.title}</h3>
              <ul className="mt-5 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {group.sections.flatMap((section) => section.images.map((image) => (
                  <li key={image.imageKey} className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                    {image.imageUrl ? (
                      <img
                        src={image.imageUrl}
                        alt={image.displayName}
                        className="h-48 w-full object-cover"
                      />
                    ) : (
                      <ImagePlaceholder label="Chưa có ảnh" className="h-48 min-h-0" />
                    )}
                    <div className="p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                        {section.title}
                      </p>
                      <h4 className="mt-1 font-semibold">{image.displayName}</h4>
                      <p className="mt-1 break-all font-mono text-xs text-concrete">
                        content/{image.imageKey}
                      </p>
                      <label className="mt-4 block text-sm font-medium">
                        Chọn ảnh (JPEG, PNG hoặc WebP; tối đa 10 MB)
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(event) => selectFile(image.imageKey, event)}
                          disabled={Boolean(busyKey)}
                          className="mt-2 block w-full text-sm text-concrete file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-semibold file:text-brand-700"
                        />
                      </label>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpload(image.imageKey)}
                          disabled={Boolean(busyKey) || !selectedFiles[image.imageKey]}
                          className="rounded-md bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {busyKey === image.imageKey ? 'Đang tải...' : image.imageUrl ? 'Thay ảnh' : 'Tải ảnh lên'}
                        </button>
                        {image.imageUrl && (
                          <button
                            type="button"
                            onClick={() => handleDelete(image)}
                            disabled={Boolean(busyKey)}
                            className="rounded-md border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            Xóa ảnh
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                )))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </section>
  )
}

export default ContentImagesSection
