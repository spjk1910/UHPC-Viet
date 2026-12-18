import { useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import AddressIcon from '../../../assets/icons/AddressIcon'
import PhoneIcon from '../../../assets/icons/PhoneIcon'
import { submitContactInquiry } from '../services/contactService'
import { useContentImages } from '../../contentImages/ContentImagesContext'

function ContactPage() {
  const { i18n, t } = useTranslation()
  const { images } = useContentImages()
  const [submissionState, setSubmissionState] = useState('idle')
  const [emailInvalid, setEmailInvalid] = useState(false)
  const [phoneInvalid, setPhoneInvalid] = useState(false)
  const { hash } = useLocation()
  const [searchParams] = useSearchParams()
  const isOtherProductInquiry = searchParams.get('type') === 'other-product'
  const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'vi'
  const footerData = i18n.getResource(locale, 'common', 'footer') ?? {}
  const contactInfo = footerData.contactInfo ?? {}
  const mapQuery = contactInfo.address || 'UHPC Viet'

  useEffect(() => {
    if (!isOtherProductInquiry && hash !== '#contact-form') return
    document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash, isOtherProductInquiry])

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    setSubmissionState('submitting')

    try {
      await submitContactInquiry({
        name: String(formData.get('name') ?? ''),
        phone: String(formData.get('phone') ?? ''),
        email: String(formData.get('email') ?? ''),
        message: String(formData.get('message') ?? ''),
      })
      form.reset()
      setEmailInvalid(false)
      setPhoneInvalid(false)
      setSubmissionState('success')
    } catch {
      setSubmissionState('error')
    }
  }

  return (
    <main>
      <section aria-labelledby="contact-page-title" className="relative isolate overflow-hidden bg-light">
        {images['contact-hero'] && (
          <img
            src={images['contact-hero']}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-[62%_center]"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-white/95 via-white/85 to-white/10"
        />
        <div className="site-container flex min-h-[300px] items-center py-12 sm:min-h-[350px] md:min-h-[390px] md:py-16">
          <div className="max-w-2xl">
            <p className="inline-flex rounded-full border border-brand-600/20 bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-700 shadow-sm">
              {t('contactPage.eyebrow')}
            </p>
            <h1 id="contact-page-title" className="mt-4 text-4xl font-extrabold leading-tight text-dark sm:text-5xl md:text-6xl">
              {t('contactPage.title')}
            </h1>
            <span aria-hidden="true" className="mt-5 block h-1 w-14 rounded-full bg-brand-600" />
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#contact-form"
                className="inline-flex items-center rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-brand-600"
              >
                {t('contactPage.formTitle')}
                <span aria-hidden="true" className="ml-2">&rarr;</span>
              </a>
              {contactInfo.phone && (
                <a
                  href={`tel:${contactInfo.phone}`}
                  className="inline-flex items-center rounded-full border border-dark/20 bg-white/80 px-5 py-3 text-sm font-semibold text-dark transition-colors hover:border-brand-600 hover:text-brand-700"
                >
                  <PhoneIcon className="mr-2 h-4 w-4" />
                  {contactInfo.phone}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="section-spacing">
        <div className="site-container grid gap-10 lg:grid-cols-[1fr_1px_1fr] lg:gap-12">
          <div>
            <h2 className="section-title text-2xl sm:text-3xl">
              {t('contactPage.informationTitle')}
            </h2>

            <div className="mt-8 space-y-5 text-concrete">
              {contactInfo.phone && (
                <a
                  href={`tel:${contactInfo.phone}`}
                  className="flex items-start gap-3 transition-colors hover:text-brand-600"
                >
                  <PhoneIcon />
                  <span>{contactInfo.phone}</span>
                </a>
              )}

              {contactInfo.address && (
                <div className="flex items-start gap-3 leading-6">
                  <AddressIcon />
                  <span>{contactInfo.address}</span>
                </div>
              )}
            </div>

            <iframe
              src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`}
              title={t('contactPage.mapTitle')}
              className="mt-8 h-64 w-full rounded-2xl border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

          <div className="hidden bg-gray-200 lg:block" />

          <form
            id="contact-form"
            className="scroll-mt-28 rounded-2xl bg-light p-6 sm:p-8"
            onSubmit={handleSubmit}
          >
            {isOtherProductInquiry && (
              <p role="status" aria-live="polite" className="mb-5 rounded-xl border border-brand-600/20 bg-brand-50 px-4 py-3 text-sm leading-6 text-brand-800">
                {t('contactPage.otherProductNotice')}
              </p>
            )}
            <h2 className="section-title text-2xl sm:text-3xl">
              {t('contactPage.formTitle')}
            </h2>

            <div className="mt-8 space-y-5">
              <label className="block text-sm font-medium text-dark">
                {t('contactPage.name')} <span className="text-red-500">*</span>
                <input
                  required
                  name="name"
                  type="text"
                  maxLength={120}
                  className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-4 py-3 font-normal outline-none transition-colors focus:border-brand-500"
                  placeholder={t('contactPage.name')}
                />
              </label>

              <label className="block text-sm font-medium text-dark">
                {t('contactPage.email')} <span className="text-red-500">*</span>
                {emailInvalid && (
                  <span id="contact-email-error" role="alert" className="mt-1 block text-xs font-normal text-red-700">
                    {t('contactPage.emailInvalid')}
                  </span>
                )}
                <input
                  required
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  aria-invalid={emailInvalid}
                  aria-describedby={emailInvalid ? 'contact-email-error' : undefined}
                  onChange={(event) => {
                    setEmailInvalid(Boolean(event.currentTarget.value) && event.currentTarget.validity.typeMismatch)
                  }}
                  onBlur={(event) => {
                    setEmailInvalid(Boolean(event.currentTarget.value) && event.currentTarget.validity.typeMismatch)
                  }}
                  className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-4 py-3 font-normal outline-none transition-colors focus:border-brand-500"
                  placeholder={t('contactPage.email')}
                />
              </label>

              <label className="block text-sm font-medium text-dark">
                {t('contactPage.phone')} <span className="text-red-500">*</span>
                {phoneInvalid && (
                  <span id="contact-phone-error" role="alert" className="mt-1 block text-xs font-normal text-red-700">
                    {t('contactPage.phoneInvalid')}
                  </span>
                )}
                <input
                  required
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  pattern="0[0-9]{9}"
                  maxLength={10}
                  aria-invalid={phoneInvalid}
                  aria-describedby={phoneInvalid ? 'contact-phone-error' : undefined}
                  onChange={(event) => {
                    setPhoneInvalid(Boolean(event.currentTarget.value) && !event.currentTarget.validity.valid)
                  }}
                  onBlur={(event) => {
                    setPhoneInvalid(Boolean(event.currentTarget.value) && !event.currentTarget.validity.valid)
                  }}
                  className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-4 py-3 font-normal outline-none transition-colors focus:border-brand-500"
                  placeholder={t('contactPage.phone')}
                />
              </label>

              <label className="block text-sm font-medium text-dark">
                {t('contactPage.message')} <span className="text-red-500">*</span>
                <textarea
                  required
                  name="message"
                  maxLength={5000}
                  className="mt-2 min-h-36 w-full resize-y rounded-lg border border-gray-200 bg-white px-4 py-3 font-normal outline-none transition-colors focus:border-brand-500"
                  placeholder={t('contactPage.message')}
                />
              </label>

              {submissionState !== 'idle' && (
                <p
                  role={submissionState === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                  className={`text-sm ${
                    submissionState === 'error' ? 'text-red-700' : 'text-brand-700'
                  }`}
                >
                  {t(`contactPage.${submissionState}`)}
                </p>
              )}

              <button
                type="submit"
                disabled={submissionState === 'submitting'}
                className="w-full rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700 sm:w-auto"
              >
                {submissionState === 'submitting'
                  ? t('contactPage.submitting')
                  : t('contactPage.submit')} →
              </button>
            </div>
          </form>
        </div>
      </section>
    </main>
  )
}

export default ContactPage
