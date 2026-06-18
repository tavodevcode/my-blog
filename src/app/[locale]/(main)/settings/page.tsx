import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { localizedPath } from '@/i18n/server-redirect'
import { AccountSettingsForm } from '@/components/ui/account-settings-form'
import { ProfileSettingsForm } from '@/components/ui/profile-settings-form'
import { SettingsMenu } from '@/components/ui/settings-menu'
import { getSettingsProfile } from '@/lib/queries/get-settings-profile'
import { localizedAlternates } from '@/lib/seo/alternates'
import { parseSettingsSection } from '@/lib/settings-section'
import { createClient } from '@/lib/supabase/server'

// Settings (feature 19), fiel al frame VgRWr: header "Settings" + menú
// lateral 260 + card de sección. Secciones por ?section= (decisión 1 del
// explore): Profile (default) edita el perfil público y Account cambia la
// password. Ruta protegida: el middleware (f8) redirige a /signin; el
// redirect de aquí es el cinturón (patrón f10/f17/f18). El frame corta tras
// la card, pero la ruta vive en (main) y hereda Nav + Footer (desviación
// aceptada, patrón f18). i18n (f57): copy y metadata localizados.

export async function generateMetadata (
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'metadata.settings' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: localizedAlternates(locale, '/settings'),
  }
}

// Los retratos del avatar son las ilustraciones generadas del repo (no hay
// backend de upload — decisión 4, mismo listado server-side que /write).
const IMAGES_DIR = path.join(process.cwd(), 'public', 'images')

interface SettingsPageProps {
  searchParams: Promise<{ section?: string | string[] }>
}

export default async function SettingsPage ({ searchParams }: SettingsPageProps) {
  const t = await getTranslations('pages.settings')
  const supabase = await createClient()
  const profile = await getSettingsProfile(supabase)
  if (profile === null) redirect(localizedPath(await getLocale(), '/signin'))

  const { section } = await searchParams
  const activeSection = parseSettingsSection(section)

  const imageFiles = await readdir(IMAGES_DIR)
  const avatarOptions = imageFiles
    .filter((file) => file.startsWith('generated-') && file.endsWith('.png'))
    .sort()
    .map((file) => `/images/${file}`)

  return (
    <main id='main' tabIndex={-1}>
      {/* Mobile (tjxYs): header [24,16,16,16] gap 4, título 32 + sub 13. */}
      <header className='flex flex-col gap-2 px-[120px] pb-7 pt-12 max-md:gap-1 max-md:px-4 max-md:pb-4 max-md:pt-6'>
        <h1 className='font-heading text-[44px] font-bold leading-[1.15] text-text-primary max-md:text-[32px]'>
          {t('title')}
        </h1>
        <p className='font-body text-[15px] leading-[1.6] text-text-secondary max-md:text-[13px]'>
          {t('subtitle')}
        </p>
      </header>

      {/* En mobile el frame tjxYs apila card de formulario PRIMERO y menú
          debajo: flex-col-reverse mantiene el DOM (menú → card) intacto. */}
      <div className='flex items-start gap-12 px-[120px] pb-[72px] pt-2 max-md:flex-col-reverse max-md:items-stretch max-md:gap-5 max-md:px-4 max-md:pb-7 max-md:pt-1'>
        <SettingsMenu active={activeSection} />
        <section
          aria-label={activeSection === 'profile' ? t('profileSection') : t('accountSection')}
          className='flex-1 rounded-xl bg-surface-card bg-[url(/images/paper-grain.png)] bg-blend-multiply px-10 py-9 shadow-featured max-md:px-5 max-md:py-6'
        >
          {activeSection === 'profile'
            ? <ProfileSettingsForm profile={profile} avatarOptions={avatarOptions} />
            : <AccountSettingsForm />}
        </section>
      </div>
    </main>
  )
}
