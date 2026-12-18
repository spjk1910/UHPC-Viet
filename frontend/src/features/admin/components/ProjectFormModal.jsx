import { useEffect, useState } from 'react'

import {
  createProject,
  updateProject,
  uploadProjectImage,
} from '../services/adminService'

const EMPTY_PROJECT = {
  projectId: '',
  name: { en: '', vi: '' },
  location: { en: '', vi: '' },
  contractor: { en: '', vi: '' },
  products: { en: '', vi: '' },
  imageUrl: '',
}
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const FIELD_CLASS = 'mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-600'
const LOCALIZED_FIELDS = [
  ['name', 'Tên dự án'],
  ['location', 'Địa điểm'],
  ['contractor', 'Nhà thầu'],
  ['products', 'Sản phẩm sử dụng'],
]

function ProjectFormModal({ project, onClose, onSaved, onProjectsChanged }) {
  const [form, setForm] = useState(() => project ? {
    ...project,
    imageUrl: project.imageUrl ?? '',
  } : EMPTY_PROJECT)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(project?.imageUrl ?? '')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!imagePreview.startsWith('blob:')) return undefined
    return () => URL.revokeObjectURL(imagePreview)
  }, [imagePreview])

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    if (field === 'imageUrl' && !imageFile) setImagePreview(value)
    setError('')
  }

  function updateLocalizedField(field, locale, value) {
    setForm((current) => ({
      ...current,
      [field]: { ...current[field], [locale]: value },
    }))
    setError('')
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0] ?? null
    if (file && !IMAGE_TYPES.has(file.type)) {
      setError('Vui lòng chọn ảnh JPEG, PNG hoặc WebP.')
      event.target.value = ''
      return
    }
    if (file && file.size > 10 * 1024 * 1024) {
      setError('Dung lượng ảnh không được vượt quá 10 MB.')
      event.target.value = ''
      return
    }
    setImageFile(file)
    setImagePreview(file ? URL.createObjectURL(file) : form.imageUrl)
    setError('')
  }

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    const projectId = form.projectId.trim()
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(projectId)) {
      setError('Mã dự án chỉ được chứa chữ cái, chữ số, dấu gạch dưới và gạch nối.')
      return
    }
    for (const [field, label] of LOCALIZED_FIELDS) {
      for (const locale of ['en', 'vi']) {
        if (!String(form[field]?.[locale] ?? '').trim()) {
          setError(`Vui lòng nhập ${label} bằng tiếng ${locale === 'en' ? 'Anh' : 'Việt'}.`)
          return
        }
      }
    }

    const payload = {
      ...form,
      projectId,
      imageUrl: form.imageUrl.trim() || null,
    }
    setIsSaving(true)
    try {
      if (project) {
        await updateProject(project.projectId, payload)
      } else {
        await createProject(payload)
      }

      if (imageFile) {
        try {
          const savedProject = await uploadProjectImage(projectId, imageFile)
          if (!savedProject?.imageUrl) {
            throw new Error('Image upload did not return an image URL')
          }
        } catch {
          await onProjectsChanged()
          setError('Đã lưu dự án nhưng tải ảnh lên thất bại. Vui lòng kiểm tra kết nối và thử lại.')
          return
        }
      }

      await onSaved(project ? 'Đã cập nhật dự án.' : 'Đã tạo dự án.')
    } catch (requestError) {
      setError(/project id already exists/i.test(requestError.message)
        ? 'Mã dự án này đã tồn tại.'
        : 'Không thể lưu dự án. Vui lòng thử lại.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-dark/60 p-3 sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-form-title"
        className="mx-auto my-2 max-w-3xl rounded-xl bg-white shadow-2xl"
      >
        <form onSubmit={handleSave}>
          <header className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-4">
            <div>
              <h2 id="project-form-title" className="text-xl font-bold">
                {project ? 'Chỉnh sửa dự án' : 'Thêm dự án'}
              </h2>
              <p className="mt-1 text-sm text-concrete">Thông tin dự án hiển thị bằng cả tiếng Việt và tiếng Anh.</p>
            </div>
            <button type="button" onClick={onClose} disabled={isSaving} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50">
              Đóng
            </button>
          </header>

          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <label className="text-sm font-semibold sm:col-span-2">
              Mã dự án
              <input
                required
                maxLength={100}
                disabled={Boolean(project)}
                value={form.projectId}
                onChange={(event) => updateField('projectId', event.target.value)}
                className={`${FIELD_CLASS} disabled:bg-gray-100`}
              />
            </label>

            {LOCALIZED_FIELDS.map(([field, label]) => (
              <fieldset key={field} className="space-y-2 sm:col-span-2">
                <legend className="text-sm font-semibold">{label}</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {['en', 'vi'].map((locale) => (
                    <label key={locale} className="text-xs font-semibold text-concrete">
                      {locale === 'en' ? 'English' : 'Tiếng Việt'}
                      <input
                        required
                        value={form[field]?.[locale] ?? ''}
                        onChange={(event) => updateLocalizedField(field, locale, event.target.value)}
                        className={FIELD_CLASS}
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}

            <label className="text-sm font-semibold sm:col-span-2">
              Đường dẫn hình ảnh
              <input
                value={form.imageUrl}
                onChange={(event) => updateField('imageUrl', event.target.value)}
                className={FIELD_CLASS}
                placeholder="Có thể tải ảnh mới lên bên dưới"
              />
            </label>
            <label className="text-sm font-semibold sm:col-span-2">
              Tải ảnh lên (JPEG, PNG hoặc WebP; tối đa 10 MB)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className={`${FIELD_CLASS} file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:font-semibold file:text-brand-700`}
              />
            </label>
            {imagePreview && (
              <img src={imagePreview} alt="Xem trước ảnh dự án" className="h-52 w-full rounded-lg object-cover sm:col-span-2" />
            )}
          </div>

          {error && <p role="alert" className="mx-5 mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <footer className="flex justify-end gap-3 border-t border-gray-200 px-5 py-4">
            <button type="button" onClick={onClose} disabled={isSaving} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50">
              Hủy
            </button>
            <button type="submit" disabled={isSaving} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
              {isSaving ? 'Đang lưu...' : 'Lưu dự án'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

export default ProjectFormModal
