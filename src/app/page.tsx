import { SiteHeader } from '@/components/marketing/site-header'
import { Hero } from '@/components/marketing/hero'
import { StatsStrip } from '@/components/marketing/logos-strip'
import { ChallengeSection } from '@/components/marketing/challenge'
import { HowItWorks } from '@/components/marketing/how-it-works'
import {
  DevotionalsSection,
  JourneysSection,
  FamilySection,
  KidsSection,
  PrayerSection,
  AiSection,
} from '@/components/marketing/feature-sections'
import { Pricing } from '@/components/marketing/pricing'
import { Faq } from '@/components/marketing/faq'
import { FinalCta } from '@/components/marketing/final-cta'
import { SiteFooter } from '@/components/marketing/site-footer'

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main id="conteudo">
        <Hero />
        <StatsStrip />
        <ChallengeSection />
        <HowItWorks />
        <DevotionalsSection />
        <JourneysSection />
        <FamilySection />
        <KidsSection />
        <PrayerSection />
        <AiSection />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  )
}
