import { useCallback, useState } from 'react';
import { CaseStudyDialog } from './components/CaseStudyDialog';
import { ContactDialog } from './components/ContactDialog';
import { CreditsDialog } from './components/CreditsDialog';
import { FinaleSection } from './components/FinaleSection';
import { TopNav } from './components/TopNav';
import { VoyageCanvas } from './components/VoyageCanvas';
import { VoyageOverlay } from './components/VoyageOverlay';
import { CASE_STUDIES } from './data/content';
import { usePrefersReducedMotion, useVoyageScroll } from './engine/useVoyageScroll';
import { LanguageProvider } from './hooks/useLanguage';
import type { CaseStudyId } from './types/portfolio';

function PortfolioShell() {
  const reducedMotion = usePrefersReducedMotion();
  const [renderEngine, setRenderEngine] = useState<'webgl-3d' | 'canvas-2d'>(() => {
    if (typeof window === 'undefined') return 'webgl-3d';
    return new URLSearchParams(window.location.search).get('engine') === '2d'
      ? 'canvas-2d'
      : 'webgl-3d';
  });
  const [webglError, setWebglError] = useState<string | null>(null);
  const { activeChapter, getProgress, registerScene, registerOverlay, jumpToChapter } =
    useVoyageScroll(reducedMotion, renderEngine, webglError);
  const [navEl, setNavEl] = useState<HTMLElement | null>(null);
  const [openCaseId, setOpenCaseId] = useState<CaseStudyId | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);

  const handleChromeRef = useCallback((el: HTMLElement | null) => setNavEl(el), []);
  const handleFallback2D = useCallback((reason: string) => {
    setWebglError(reason);
    setRenderEngine('canvas-2d');
  }, []);
  const activeStudy = CASE_STUDIES.find((s) => s.id === openCaseId) ?? null;

  return (
    <>
      <TopNav
        activeChapter={activeChapter}
        onJump={jumpToChapter}
        onOpenContact={() => setContactOpen(true)}
        onChromeRef={handleChromeRef}
      />

      <main className="portfolio-main">
        {!reducedMotion && (
          <>
            <VoyageCanvas
              reducedMotion={reducedMotion}
              engine={renderEngine}
              getProgress={getProgress}
              registerScene={registerScene}
              onFallback2D={handleFallback2D}
            />
            <div id="voyage-track" className="voyage-track" aria-hidden="true" />
          </>
        )}

        <VoyageOverlay
          reducedMotion={reducedMotion}
          navElement={navEl}
          registerOverlay={registerOverlay}
          onJump={jumpToChapter}
          onOpenCase={setOpenCaseId}
        />

        <FinaleSection
          onOpenCase={setOpenCaseId}
          onOpenContact={() => setContactOpen(true)}
          onOpenCredits={() => setCreditsOpen(true)}
          onJump={jumpToChapter}
        />
      </main>

      <CaseStudyDialog study={activeStudy} onClose={() => setOpenCaseId(null)} />
      <ContactDialog open={contactOpen} onClose={() => setContactOpen(false)} />
      <CreditsDialog open={creditsOpen} onClose={() => setCreditsOpen(false)} />
    </>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <PortfolioShell />
    </LanguageProvider>
  );
}
