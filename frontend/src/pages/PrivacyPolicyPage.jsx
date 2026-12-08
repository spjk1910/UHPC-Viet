import { useTranslation } from 'react-i18next'

function PrivacyPolicyPage() {
  const { i18n, t } = useTranslation()
  const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'vi'
  const footerData = i18n.getResource(locale, 'common', 'footer') ?? {}
  const contactInfo = footerData.contactInfo ?? {}
  const sections = t('privacyPolicyPage.sections', { returnObjects: true })

  return (
    <main>
      <section className="bg-dark py-10 text-white sm:py-14">
        <div className="site-container">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-100">
            {t('privacyPolicyPage.eyebrow')}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            {t('privacyPolicyPage.title')}
          </h1>
          <p className="mt-3 text-sm text-white/70">
            {t('privacyPolicyPage.updatedAt')}
          </p>
        </div>
      </section>

      <section className="site-container max-w-4xl py-10 sm:py-14">
        <p className="text-base leading-7 text-concrete">
          {t('privacyPolicyPage.introduction')}
        </p>

        <div className="mt-8 space-y-8">
          {Object.entries(sections).map(([key, section]) => (
            <section key={key} aria-labelledby={`privacy-${key}`}>
              <h2 id={`privacy-${key}`} className="text-xl font-bold text-dark">
                {section.title}
              </h2>
              <div className="mt-3 space-y-3">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="text-sm leading-7 text-concrete sm:text-base">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-8 border-t border-gray-200 pt-6">
          <h2 className="text-xl font-bold text-dark">
            {t('privacyPolicyPage.contact.title')}
          </h2>
          <p className="mt-3 text-sm leading-7 text-concrete sm:text-base">
            {t('privacyPolicyPage.contact.description')}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-brand-700">
            {contactInfo.email && (
              <a className="underline underline-offset-4" href={`mailto:${contactInfo.email}`}>
                {contactInfo.email}
              </a>
            )}
            {contactInfo.phone && (
              <a className="underline underline-offset-4" href={`tel:${contactInfo.phone}`}>
                {contactInfo.phone}
              </a>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}

export default PrivacyPolicyPage
