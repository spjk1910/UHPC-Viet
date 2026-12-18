import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import { useProjects } from '../hooks/useProjects'
import { useContentImages } from '../../contentImages/ContentImagesContext'

const projectFields = ['location', 'contractor', 'products']

function ProjectsPage() {
  const { t, i18n } = useTranslation()
  const { hash } = useLocation()
  const { images } = useContentImages()
  const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'vi'
  const { projects, isLoading, error } = useProjects(locale)

  useEffect(() => {
    if (!hash) return undefined

    const frame = window.requestAnimationFrame(() => {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })

    return () => window.cancelAnimationFrame(frame)
  }, [hash, projects])

  return (
    <main>
      <section className="relative isolate overflow-hidden">
        {images['projects-hero'] && (
          <img
            src={images['projects-hero']}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
            style={{ transform: 'scaleX(-1)' }}
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-white/95 via-white/85 to-white/15"
        />
        <div className="site-container flex min-h-[320px] items-center py-12 sm:min-h-[380px] md:min-h-[430px]">
          <div className="max-w-xl">
            <p className="inline-flex rounded-full border border-brand-600/20 bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-700 shadow-sm">
              {t('projectsPage.eyebrow')}
            </p>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight text-dark sm:text-4xl md:text-5xl">
              {t('projectsPage.title')}
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-7 text-dark/75 sm:text-base">
              {t('projectsPage.description')}
            </p>
            <a href="#projects-list" className="mt-6 inline-flex items-center rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-600">
              {t('home.applications.action')}
              <span aria-hidden="true" className="ml-2">&rarr;</span>
            </a>
          </div>
        </div>
      </section>

      <section className="bg-light py-10 sm:py-14">
        <div id="projects-list" className="site-container scroll-mt-28">
          {isLoading ? (
            <p className="rounded-xl bg-white p-5 text-concrete">{t('projectsPage.loading')}</p>
          ) : error ? (
            <p role="alert" className="rounded-xl bg-red-50 p-5 text-red-700">{t('projectsPage.loadError')}</p>
          ) : projects.length === 0 ? (
            <p className="rounded-xl bg-white p-5 text-concrete">{t('projectsPage.empty')}</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {projects.map((project) => (
                <article
                  id={project.projectId}
                  key={project.projectId}
                  className="scroll-mt-24 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
                >
                  {project.imageUrl && (
                    <img
                      src={project.imageUrl}
                      alt={project.name}
                      loading="lazy"
                      decoding="async"
                      className="h-56 w-full object-cover"
                    />
                  )}
                  <div className="p-5 sm:p-6">
                    <h2 className="text-xl font-bold text-dark">{project.name}</h2>
                    <dl className="mt-5 space-y-4">
                      {projectFields.map((field) => (
                        <div key={field}>
                          <dt className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                            {t(`projectsPage.fields.${field}`)}
                          </dt>
                          <dd className="mt-1 text-sm leading-6 text-concrete">{project[field]}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}

export default ProjectsPage
