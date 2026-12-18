import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { APP_ROUTES } from '../../../config/appRoutes'
import CloseIcon from '../../../assets/icons/CloseIcon'
import {
  deleteProduct,
  deleteProject,
  deleteContactInquiry,
  getAdminContactInquiries,
  getAdminProducts,
  getAdminProjects,
  signOutAdmin,
  updateContactInquiryReadStatus,
} from '../services/adminService'
import ProductFormModal from '../components/ProductFormModal'
import ProjectFormModal from '../components/ProjectFormModal'
import ContentImagesSection from '../components/ContentImagesSection'
import viCommon from '../../../locales/vi/common.json'
import { productTypeToCategoryKey } from '../../products/utils/productCategoryKeys'

function AdminDashboardPage() {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [projects, setProjects] = useState([])
  const [contactInquiries, setContactInquiries] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [areProjectsLoading, setAreProjectsLoading] = useState(true)
  const [areContactInquiriesLoading, setAreContactInquiriesLoading] = useState(false)
  const [selectedContactInquiry, setSelectedContactInquiry] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [activeSection, setActiveSection] = useState('products')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [isProjectFormOpen, setIsProjectFormOpen] = useState(false)
  const [editingProject, setEditingProject] = useState(null)

  const loadProducts = useCallback(async () => {
    setError('')
    setIsLoading(true)
    try {
      setProducts(await getAdminProducts())
    } catch {
      setError('Không thể tải danh sách sản phẩm. Vui lòng thử lại.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loadProjects = useCallback(async () => {
    setError('')
    setAreProjectsLoading(true)
    try {
      setProjects(await getAdminProjects())
    } catch {
      setError('Không thể tải danh sách dự án. Vui lòng thử lại.')
    } finally {
      setAreProjectsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([getAdminProducts(), getAdminProjects()])
      .then(([productResult, projectResult]) => {
        if (active) {
          setProducts(productResult)
          setProjects(projectResult)
        }
      })
      .catch(() => {
        if (active) setError('Không thể tải dữ liệu quản trị. Vui lòng thử lại.')
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
          setAreProjectsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!selectedContactInquiry) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') setSelectedContactInquiry(null)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedContactInquiry])

  async function loadContactInquiries() {
    setError('')
    setAreContactInquiriesLoading(true)
    try {
      setContactInquiries(await getAdminContactInquiries())
    } catch {
      setError('Không thể tải danh sách yêu cầu liên hệ. Vui lòng thử lại.')
    } finally {
      setAreContactInquiriesLoading(false)
    }
  }

  function openCreateForm() {
    setEditingProduct(null)
    setIsFormOpen(true)
    setError('')
    setNotice('')
  }

  function openEditForm(product) {
    setEditingProduct(product)
    setIsFormOpen(true)
    setError('')
    setNotice('')
  }

  async function handleSaved(message) {
    setIsFormOpen(false)
    setEditingProduct(null)
    setNotice(message)
    await loadProducts()
  }

  async function handleProductsChanged() {
    await loadProducts()
  }

  function openCreateProjectForm() {
    setEditingProject(null)
    setIsProjectFormOpen(true)
    setError('')
    setNotice('')
  }

  function openEditProjectForm(project) {
    setEditingProject(project)
    setIsProjectFormOpen(true)
    setError('')
    setNotice('')
  }

  async function handleProjectSaved(message) {
    setIsProjectFormOpen(false)
    setEditingProject(null)
    setNotice(message)
    await loadProjects()
  }

  async function handleProjectsChanged() {
    await loadProjects()
  }

  async function handleContactInquiryReadStatus(inquiry) {
    setError('')
    setNotice('')
    try {
      const updatedInquiry = await updateContactInquiryReadStatus(
        inquiry.id,
        !inquiry.read,
      )
      setContactInquiries((current) => current.map((item) => (
        item.id === updatedInquiry.id ? updatedInquiry : item
      )))
      setSelectedContactInquiry((current) => (
        current?.id === updatedInquiry.id ? updatedInquiry : current
      ))
    } catch {
      setError('Không thể cập nhật trạng thái yêu cầu liên hệ. Vui lòng thử lại.')
    }
  }

  async function handleDeleteContactInquiry(inquiry) {
    if (!window.confirm(`Bạn có chắc muốn xóa yêu cầu liên hệ từ "${inquiry.name}" không?`)) return

    setError('')
    setNotice('')
    try {
      await deleteContactInquiry(inquiry.id)
      setContactInquiries((current) => current.filter((item) => item.id !== inquiry.id))
      setSelectedContactInquiry((current) => (
        current?.id === inquiry.id ? null : current
      ))
      setNotice('Đã xóa yêu cầu liên hệ.')
    } catch {
      setError('Không thể xóa yêu cầu liên hệ. Vui lòng thử lại.')
    }
  }

  async function handleDelete(product) {
    if (!window.confirm(`Bạn có chắc muốn xóa "${product.productName?.vi || product.productName?.en || product.slug}" không?`)) return

    setError('')
    setNotice('')
    try {
      await deleteProduct(product.slug)
      setNotice('Đã xóa sản phẩm.')
      await loadProducts()
    } catch {
      setError('Không thể xóa sản phẩm. Vui lòng thử lại.')
    }
  }

  async function handleDeleteProject(project) {
    if (!window.confirm(`Bạn có chắc muốn xóa dự án "${project.name?.vi || project.projectId}" không?`)) return

    setError('')
    setNotice('')
    try {
      await deleteProject(project.projectId)
      setNotice('Đã xóa dự án.')
      await loadProjects()
    } catch {
      setError('Không thể xóa dự án. Vui lòng thử lại.')
    }
  }

  async function handleSignOut() {
    try {
      await signOutAdmin()
      navigate(APP_ROUTES.admin, { replace: true })
    } catch {
      setError('Không thể đăng xuất. Vui lòng thử lại.')
    }
  }

  return (
    <main className="min-h-screen bg-light">
      <header className="border-b border-gray-200 bg-white">
        <div className="site-container flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="text-sm font-semibold text-brand-700">UHPC Viet</p>
            <h1 className="text-2xl font-bold">Quản lý nội dung</h1>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-50"
          >
            Đăng xuất
          </button>
        </div>
      </header>

      {error && <p role="alert" className="site-container mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="site-container mt-5 break-all rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-700">{notice}</p>}

      <div className="site-container py-8">
        <nav aria-label="Khu vực quản trị" className="mb-8 flex flex-wrap gap-2 border-b border-gray-200">
          {[
            ['products', 'Sản phẩm'],
            ['projects', 'Dự án'],
            ['content-images', 'Ảnh website'],
            ['contact-inquiries', 'Yêu cầu liên hệ'],
          ].map(([section, label]) => (
            <button
              key={section}
              type="button"
              onClick={() => {
                setActiveSection(section)
                setError('')
                setNotice('')
                if (section === 'contact-inquiries') void loadContactInquiries()
              }}
              aria-current={activeSection === section ? 'page' : undefined}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
                activeSection === section
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-concrete hover:text-dark'
              }`}
            >
              {label}
              {section === 'contact-inquiries' && contactInquiries.some((inquiry) => !inquiry.read) && (
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">
                  {contactInquiries.filter((inquiry) => !inquiry.read).length}
                </span>
              )}
            </button>
          ))}
        </nav>

        {activeSection === 'products' ? (
          <section>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">Sản phẩm</h2>
              <button
                type="button"
                onClick={openCreateForm}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Thêm sản phẩm
              </button>
            </div>

            {isLoading ? (
              <p className="mt-6 text-concrete">Đang tải sản phẩm...</p>
            ) : products.length === 0 ? (
              <p className="mt-6 rounded-xl bg-white p-5 text-concrete">Không tìm thấy sản phẩm.</p>
            ) : (
              <ul className="mt-5 divide-y divide-gray-200 rounded-xl bg-white">
                {products.map((product) => (
                  <li key={product.productId} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{product.productName?.vi || product.productName?.en || product.productId}</p>
                      <p className="text-sm text-concrete">
                        {product.slug} · {viCommon.categories[productTypeToCategoryKey(product.productType)] ?? product.productType}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(product)}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-semibold hover:bg-gray-50"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(product)}
                        className="rounded-md border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50"
                      >
                        Xóa
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : activeSection === 'projects' ? (
          <section>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">Dự án</h2>
              <button
                type="button"
                onClick={openCreateProjectForm}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Thêm dự án
              </button>
            </div>

            {areProjectsLoading ? (
              <p className="mt-6 text-concrete">Đang tải dự án...</p>
            ) : projects.length === 0 ? (
              <p className="mt-6 rounded-xl bg-white p-5 text-concrete">Không tìm thấy dự án.</p>
            ) : (
              <ul className="mt-5 divide-y divide-gray-200 rounded-xl bg-white">
                {projects.map((project) => (
                  <li key={project.projectId} className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="flex min-w-0 items-center gap-4">
                      {project.imageUrl && (
                        <img src={project.imageUrl} alt="" className="h-16 w-20 shrink-0 rounded-md object-cover" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{project.name?.vi || project.name?.en || project.projectId}</p>
                        <p className="text-sm text-concrete">{project.projectId} · {project.location?.vi || project.location?.en}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditProjectForm(project)}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-semibold hover:bg-gray-50"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(project)}
                        className="rounded-md border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50"
                      >
                        Xóa
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : activeSection === 'contact-inquiries' ? (
          <section>
            <h2 className="text-xl font-bold">Yêu cầu liên hệ</h2>
            {areContactInquiriesLoading ? (
              <p className="mt-6 text-concrete">Đang tải yêu cầu liên hệ...</p>
            ) : contactInquiries.length === 0 ? (
              <p className="mt-6 rounded-xl bg-white p-5 text-concrete">Chưa có yêu cầu liên hệ.</p>
            ) : (
              <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {contactInquiries.map((inquiry) => (
                  <li key={inquiry.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setError('')
                        setSelectedContactInquiry(inquiry)
                      }}
                      aria-haspopup="dialog"
                      className={`flex h-full w-full flex-col items-start rounded-xl border p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                        inquiry.read
                          ? 'border-gray-200 bg-white'
                          : 'border-brand-200 bg-brand-50/60'
                      }`}
                    >
                      <span className="flex w-full items-center justify-between gap-3">
                        <span className="truncate font-semibold text-dark">{inquiry.name}</span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                          inquiry.read
                            ? 'bg-gray-100 text-concrete'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {inquiry.read ? 'Đã đọc' : 'Chưa đọc'}
                        </span>
                      </span>
                      <span className="mt-2 text-sm text-brand-700">{inquiry.phone}</span>
                      {inquiry.email && (
                        <span className="mt-1 max-w-full truncate text-sm text-concrete">
                          {inquiry.email}
                        </span>
                      )}
                      <span className="mt-1 text-xs text-concrete">
                        {new Date(inquiry.submittedAt).toLocaleString('vi-VN')}
                      </span>
                      {inquiry.productName && (
                        <span className="mt-3 text-sm font-medium text-dark">
                          Sản phẩm: {inquiry.productName}
                        </span>
                      )}
                      <span className="mt-3 max-h-20 overflow-hidden whitespace-pre-wrap text-sm leading-6 text-concrete">
                        {inquiry.message || 'Không có nội dung tin nhắn.'}
                      </span>
                      <span className="mt-4 text-sm font-semibold text-brand-700">
                        Xem yêu cầu →
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : (
          <ContentImagesSection />
        )}
      </div>

      {isFormOpen && (
        <ProductFormModal
          product={editingProduct}
          products={products}
          onProductsChanged={handleProductsChanged}
          onClose={() => {
            setIsFormOpen(false)
            setEditingProduct(null)
          }}
          onSaved={handleSaved}
        />
      )}
      {isProjectFormOpen && (
        <ProjectFormModal
          project={editingProject}
          onClose={() => {
            setIsProjectFormOpen(false)
            setEditingProject(null)
          }}
          onProjectsChanged={handleProjectsChanged}
          onSaved={handleProjectSaved}
        />
      )}
      {selectedContactInquiry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedContactInquiry(null)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-inquiry-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-brand-700">Yêu cầu liên hệ</p>
                <h2 id="contact-inquiry-title" className="mt-1 text-xl font-bold text-dark">
                  {selectedContactInquiry.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedContactInquiry(null)}
                aria-label="Đóng yêu cầu liên hệ"
                className="rounded-md p-1 text-concrete transition-colors hover:bg-gray-100 hover:text-dark"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </header>

            <div className="space-y-5 p-5">
              {error && (
                <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-concrete">Số điện thoại</p>
                  <a
                    href={`tel:${selectedContactInquiry.phone}`}
                    className="mt-1 inline-block font-medium text-brand-700 hover:underline"
                  >
                    {selectedContactInquiry.phone}
                  </a>
                </div>
                {selectedContactInquiry.email && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-concrete">Email</p>
                    <a
                      href={`mailto:${selectedContactInquiry.email}`}
                      className="mt-1 inline-block break-all font-medium text-brand-700 hover:underline"
                    >
                      {selectedContactInquiry.email}
                    </a>
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-concrete">Thời gian gửi</p>
                  <p className="mt-1 font-medium text-dark">
                    {new Date(selectedContactInquiry.submittedAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                {selectedContactInquiry.productName && (
                  <div className="sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-concrete">Sản phẩm quan tâm</p>
                    <p className="mt-1 font-medium text-dark">{selectedContactInquiry.productName}</p>
                  </div>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-concrete">Nội dung yêu cầu</p>
                <p className="mt-2 whitespace-pre-wrap rounded-lg bg-light p-4 text-sm leading-6 text-dark">
                  {selectedContactInquiry.message || 'Không có nội dung tin nhắn.'}
                </p>
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-gray-200 pt-4">
                <button
                  type="button"
                  onClick={() => handleContactInquiryReadStatus(selectedContactInquiry)}
                  className="rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold hover:bg-gray-50"
                >
                  {selectedContactInquiry.read ? 'Đánh dấu chưa đọc' : 'Đánh dấu đã đọc'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteContactInquiry(selectedContactInquiry)}
                  className="rounded-md border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
                >
                  Xóa yêu cầu
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default AdminDashboardPage
