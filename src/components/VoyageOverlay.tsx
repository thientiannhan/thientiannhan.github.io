import { useEffect, useRef } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { CRAFT_CARDS, ECOSYSTEM_ROWS, REDUCED_PHASES, ROAD_BEATS, SEA_BEATS, UI_COPY } from '../data/content';
import { useLanguage } from '../hooks/useLanguage';
import { clamp, invLerp, smoothstep, type VoyageState } from '../engine/voyageTimeline';
import type { VoyageTickListener } from '../engine/useVoyageScroll';
import type { CaseStudyId, ChapterId } from '../types/portfolio';
import { assetUrl } from '../utils/assetUrl';

interface VoyageOverlayProps {
  reducedMotion: boolean;
  navElement: HTMLElement | null;
  registerOverlay: (fn: VoyageTickListener | null) => void;
  onJump: (id: ChapterId) => void;
  onOpenCase: (id: CaseStudyId) => void;
}

/**
 * Editorial HTML overlay synchronized directly via DOM refs in the single rAF loop.
 * Zero React setState during scrolling!
 */
export function VoyageOverlay({
  reducedMotion,
  navElement,
  registerOverlay,
  onJump,
  onOpenCase,
}: VoyageOverlayProps) {
  const { lang } = useLanguage();

  const yardRef = useRef<HTMLDivElement>(null);
  const watermarkRef = useRef<HTMLDivElement>(null);
  const craftPanelRef = useRef<HTMLDivElement>(null);
  const craftTrackRef = useRef<HTMLDivElement>(null);
  const roadWrapRef = useRef<HTMLDivElement>(null);
  const roadBeatsRef = useRef<HTMLDivElement>(null);
  const seaWrapRef = useRef<HTMLDivElement>(null);
  const seaBeatsRef = useRef<HTMLDivElement>(null);
  const finaleVeilRef = useRef<HTMLDivElement>(null);
  const finalePreviewRef = useRef<HTMLDivElement>(null);
  const progressRailRef = useRef<HTMLDivElement>(null);
  const metricsRef = useRef({
    casesDocTop: Number.POSITIVE_INFINITY,
    craftMaxShift: 0,
    vh: typeof window !== 'undefined' ? window.innerHeight : 900,
    isMobile: typeof window !== 'undefined' ? window.innerWidth <= 768 : false,
  });

  useEffect(() => {
    if (reducedMotion) return;

    const measure = () => {
      const casesEl = document.getElementById('cases');
      const casesDocTop = casesEl
        ? casesEl.getBoundingClientRect().top + window.scrollY
        : Number.POSITIVE_INFINITY;
      const craftMaxShift =
        craftTrackRef.current && craftPanelRef.current
          ? Math.max(0, craftTrackRef.current.scrollWidth - craftPanelRef.current.clientWidth + 64)
          : 0;
      metricsRef.current = {
        casesDocTop,
        craftMaxShift,
        vh: window.innerHeight,
        isMobile: window.innerWidth <= 768,
      };
    };
    measure();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    const trackEl = document.getElementById('voyage-track');
    if (ro && trackEl) ro.observe(trackEl);
    if (ro && craftTrackRef.current) ro.observe(craftTrackRef.current);
    if (ro && craftPanelRef.current) ro.observe(craftPanelRef.current);
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    document.fonts?.ready.then(measure).catch(() => {});

    let prevYardPtr: boolean | null = null;
    let prevCraftVis: boolean | null = null;
    let prevCraftPtr: boolean | null = null;
    let prevRoadVis: boolean | null = null;
    let prevRoadPtr: boolean | null = null;
    let prevSeaVis: boolean | null = null;
    let prevSeaPtr: boolean | null = null;
    let prevFinaleVis: boolean | null = null;

    const onTick: VoyageTickListener = (s: VoyageState, p: number) => {
      const scrollY = window.scrollY;
      const m = metricsRef.current;

      if (navElement) {
        navElement.dataset.chrome = s.chrome;
        navElement.dataset.scrolled = p > 0.01 ? 'true' : 'false';
      }
      if (progressRailRef.current) {
        progressRailRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      // Act 1 Hero copy sits cleanly in upper sky pocket and dissolves smoothly
      if (yardRef.current) {
        yardRef.current.style.opacity = s.heroOpacity.toFixed(3);
        yardRef.current.style.transform = `translate3d(0, ${(-p * 260).toFixed(1)}px, 0)`;
        const yardPtr = s.heroOpacity > 0.15;
        if (yardPtr !== prevYardPtr) {
          prevYardPtr = yardPtr;
          yardRef.current.style.pointerEvents = yardPtr ? 'auto' : 'none';
        }
      }

      // Act 2 Upper giant watermark glides behind rolling truck
      if (watermarkRef.current) {
        const wOp = smoothstep(invLerp(0.19, 0.23, p)) * (1 - smoothstep(invLerp(0.375, 0.405, p)));
        watermarkRef.current.style.opacity = (wOp * 0.11).toFixed(3);
        const shift = (0.45 - s.craftWatermarkX) * 44;
        watermarkRef.current.style.transform = `translate3d(${shift.toFixed(2)}%, 0, 0)`;
      }

      // Act 2 Lower dark horizontal scrub stage locked directly below the projected truck tire line!
      if (craftPanelRef.current && craftTrackRef.current) {
        const outT = smoothstep(invLerp(0.376, 0.408, p));
        const vis = s.craftFloorOpacity > 0.01;
        const ptr = s.craftFloorOpacity > 0.5;
        if (vis !== prevCraftVis) {
          prevCraftVis = vis;
          craftPanelRef.current.style.visibility = vis ? 'visible' : 'hidden';
        }
        if (ptr !== prevCraftPtr) {
          prevCraftPtr = ptr;
          craftPanelRef.current.style.pointerEvents = ptr ? 'auto' : 'none';
        }
        if (vis) {
          const padPct = m.isMobile ? 2.2 : 0.8;
          const drawerTop = Math.min(98, s.horizonScreenY + padPct);
          const exitShift = outT * 104;
          craftPanelRef.current.style.opacity = s.craftFloorOpacity.toFixed(3);
          craftPanelRef.current.style.top = `${drawerTop.toFixed(2)}%`;
          craftPanelRef.current.style.transform = `translate3d(0, ${exitShift.toFixed(2)}%, 0)`;
          const x = -(s.craftScrollX * m.craftMaxShift);
          craftTrackRef.current.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
        }
      }

      // Act 4 Vertical highway split (pure white margins: pinned left, hairline beats scrolling right)
      if (roadWrapRef.current && roadBeatsRef.current) {
        const vis = s.roadOverlayOpacity > 0.01;
        const ptr = s.roadOverlayOpacity > 0.4;
        if (vis !== prevRoadVis) {
          prevRoadVis = vis;
          roadWrapRef.current.style.visibility = vis ? 'visible' : 'hidden';
        }
        if (ptr !== prevRoadPtr) {
          prevRoadPtr = ptr;
          roadWrapRef.current.style.pointerEvents = ptr ? 'auto' : 'none';
        }
        if (vis) {
          roadWrapRef.current.style.opacity = s.roadOverlayOpacity.toFixed(3);
          const beatY = (0.14 - s.roadOverlayProgress * 1.15) * 100;
          roadBeatsRef.current.style.transform = `translate3d(0, ${beatY.toFixed(2)}%, 0)`;
        }
      }

      // Act 5 Ocean zoom-out borderless editorial beats
      if (seaWrapRef.current && seaBeatsRef.current) {
        const vis = s.seaOverlayOpacity > 0.01;
        const ptr = s.seaOverlayOpacity > 0.4;
        if (vis !== prevSeaVis) {
          prevSeaVis = vis;
          seaWrapRef.current.style.visibility = vis ? 'visible' : 'hidden';
        }
        if (ptr !== prevSeaPtr) {
          prevSeaPtr = ptr;
          seaWrapRef.current.style.pointerEvents = ptr ? 'auto' : 'none';
        }
        if (vis) {
          seaWrapRef.current.style.opacity = s.seaOverlayOpacity.toFixed(3);
          const seaY = (0.12 - s.seaOverlayProgress * 1.05) * 100;
          seaBeatsRef.current.style.transform = `translate3d(0, ${seaY.toFixed(2)}%, 0)`;
        }
      }

      // Act 6 Pure white Finale wipe revealed directly behind the cargo jet's wings!
      if (finaleVeilRef.current) {
        const vis = s.finaleWipe > 0.002;
        if (vis !== prevFinaleVis) {
          prevFinaleVis = vis;
          finaleVeilRef.current.style.visibility = vis ? 'visible' : 'hidden';
        }
        if (vis) {
          const w = clamp(s.finaleWipe * 110 - 5, 0, 100);
          finaleVeilRef.current.style.clipPath = `inset(0 ${(100 - w).toFixed(2)}% 0 0)`;
        }
      }
      if (finalePreviewRef.current) {
        const casesTop = m.casesDocTop - scrollY;
        const previewFade = clamp((casesTop - m.vh * 0.88) / (m.vh * 0.12), 0, 1);
        finalePreviewRef.current.style.opacity = previewFade.toFixed(3);
      }
    };

    registerOverlay(onTick);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      registerOverlay(null);
    };
  }, [reducedMotion, navElement, registerOverlay, lang]);

  if (reducedMotion) {
    return (
      <section id="yard" className="reduced-hero">
        <div className="reduced-hero__inner">
          <div className="reduced-hero__stage">
            <img
              className="reduced-hero__bg"
              src={assetUrl('/assets/photos/gantry-sunset.jpg')}
              alt=""
              aria-hidden="true"
            />
            <div className="reduced-hero__scrim" aria-hidden="true" />
            <div className="reduced-hero__copy">
              <p className="yard-subtitle">{UI_COPY.yard.subtitle[lang]}</p>
              <h1 className="editorial-display">
                <strong>{UI_COPY.yard.displayLine1[lang]}</strong>{' '}
                <span className="editorial-serif">{UI_COPY.yard.displayLine2[lang]}</span>
              </h1>
              <p className="yard-lead">{UI_COPY.yard.lead[lang]}</p>
              <div className="yard-actions">
                <button type="button" className="btn-primary" onClick={() => onJump('cases')}>
                  <span>{UI_COPY.yard.secondaryCta[lang]}</span>
                  <ArrowDownRight size={18} strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>
          <ol className="reduced-phases" aria-label={lang === 'vi' ? 'Sáu pha hành trình' : 'Six journey phases'}>
            {REDUCED_PHASES.map((phase) => (
              <li key={phase.code} id={phase.anchorId} className="reduced-phase">
                <button
                  type="button"
                  className="reduced-phase__trigger"
                  onClick={() => onOpenCase(phase.caseId)}
                >
                  <span className="reduced-phase__code mono">{phase.code}</span>
                  <h3>{phase.title[lang]}</h3>
                  <p>{phase.summary[lang]}</p>
                </button>
              </li>
            ))}
          </ol>
          <div className="reduced-tracks">
            {CRAFT_CARDS.map((card) => (
              <button
                key={card.caseId}
                type="button"
                className="craft-card craft-card--light"
                onClick={() => onOpenCase(card.caseId)}
              >
                <div className="craft-card__media" data-fit={card.imageFit ?? 'cover'}>
                  <img
                    src={card.image}
                    alt={card.imageAlt[lang]}
                    loading="lazy"
                    style={{
                      objectFit: card.imageFit ?? 'cover',
                      objectPosition: card.imagePosition ?? 'center',
                    }}
                  />
                </div>
                <div className="craft-card__content">
                  <span className="craft-card__mode">{card.mode[lang]}</span>
                  <h3>{card.title[lang]}</h3>
                  <p>{card.body[lang]}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="progress-rail" ref={progressRailRef} aria-hidden="true" />

      <div className="voyage-overlay">
        {/* Act 1: Daylight Yard Hero Copy */}
        <div className="overlay-yard" ref={yardRef}>
          <p className="yard-subtitle">{UI_COPY.yard.subtitle[lang]}</p>
          <h1 className="editorial-display">
            <strong>{UI_COPY.yard.displayLine1[lang]}</strong>
            <br />
            <span className="editorial-serif">{UI_COPY.yard.displayLine2[lang]}</span>
          </h1>
          <p className="yard-lead">{UI_COPY.yard.lead[lang]}</p>
          <div className="yard-actions">
            <button type="button" className="btn-primary" onClick={() => onJump('craft')}>
              <span>{UI_COPY.yard.primaryCta[lang]}</span>
              <ArrowDownRight size={18} strokeWidth={1.5} />
            </button>
            <button type="button" className="btn-secondary" onClick={() => onJump('cases')}>
              {UI_COPY.yard.secondaryCta[lang]}
            </button>
          </div>
        </div>

        {/* Act 2: Giant gliding background watermark behind rolling truck */}
        <div className="craft-watermark" ref={watermarkRef} aria-hidden="true">
          {UI_COPY.craft.watermark[lang]}
        </div>

        {/* Act 2: Dark lower horizontal scrub track */}
        <div className="craft-drawer" ref={craftPanelRef}>
          <div className="craft-track" ref={craftTrackRef}>
            <div className="craft-lead-panel">
              <h2 className="editorial-chapter">
                <strong>{UI_COPY.craft.headingBold[lang]}</strong>
                <br />
                <span className="editorial-serif">{UI_COPY.craft.headingSerif[lang]}</span>
              </h2>
              <p className="craft-lead-copy">{UI_COPY.craft.body[lang]}</p>
              <div className="craft-metrics-strip">
                {UI_COPY.craft.metrics.map((m) => (
                  <div key={m.label.en} className="craft-metric">
                    <strong className="tabular">{m.value}</strong>
                    <span>{m.label[lang]}</span>
                  </div>
                ))}
              </div>
            </div>

            {CRAFT_CARDS.map((card) => (
              <article key={card.caseId} className="craft-card">
                <button
                  type="button"
                  className="craft-card__trigger"
                  onClick={() => onOpenCase(card.caseId)}
                >
                  <div className="craft-card__media" data-fit={card.imageFit ?? 'cover'}>
                    <img
                      src={card.image}
                      alt={card.imageAlt[lang]}
                      loading="lazy"
                      style={{
                        objectFit: card.imageFit ?? 'cover',
                        objectPosition: card.imagePosition ?? 'center',
                      }}
                    />
                  </div>
                  <div className="craft-card__content">
                    <span className="craft-card__mode">{card.mode[lang]}</span>
                    <h3 className="craft-card__title">{card.title[lang]}</h3>
                    <p className="craft-card__body">{card.body[lang]}</p>
                    <span className="inline-link inline-link--dark">
                      <span>{card.cta[lang]}</span>
                      <ArrowUpRight size={15} strokeWidth={1.5} />
                    </span>
                  </div>
                </button>
              </article>
            ))}
          </div>
        </div>

        {/* Act 4: Pure white vertical highway editorial split */}
        <div className="road-overlay" ref={roadWrapRef}>
          <div className="road-col-left">
            <h2 className="editorial-chapter editorial-chapter--light">
              <strong>{UI_COPY.road.headingBold[lang]}</strong>
              <br />
              <span className="editorial-serif">{UI_COPY.road.headingSerif[lang]}</span>
            </h2>
            <p className="road-left-lead">{UI_COPY.road.lead[lang]}</p>
          </div>
          <div className="road-col-right">
            <div className="road-beats-stack" ref={roadBeatsRef}>
              {ROAD_BEATS.map((beat) => (
                <article key={beat.title.en} className="hairline-beat hairline-beat--light">
                  {beat.metric && (
                    <div className="beat-metric">
                      <strong className="tabular">{beat.metric.value}</strong>
                      <span>{beat.metric.label[lang]}</span>
                    </div>
                  )}
                  <h3>{beat.title[lang]}</h3>
                  <p>{beat.body[lang]}</p>
                  <button
                    type="button"
                    className="inline-link"
                    onClick={() => onOpenCase(beat.caseId)}
                  >
                    <span>{UI_COPY.road.openCase[lang]}</span>
                    <ArrowUpRight size={15} strokeWidth={1.5} />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </div>

        {/* Act 5: Deep sapphire ocean borderless white beats */}
        <div className="sea-overlay" ref={seaWrapRef}>
          <div className="sea-col-left">
            <h2 className="editorial-chapter editorial-chapter--dark">
              <strong>{UI_COPY.sea.headingBold[lang]}</strong>
              <br />
              <span className="editorial-serif">{UI_COPY.sea.headingSerif[lang]}</span>
            </h2>
            <p className="sea-left-lead">{UI_COPY.sea.caption[lang]}</p>
            <div className="sea-eco-mini">
              <span>{UI_COPY.sea.ecosystemTitle[lang]}</span>
              <ul>
                {ECOSYSTEM_ROWS.map((row) => (
                  <li key={row.name}>{row.name}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="sea-col-right">
            <div className="sea-beats-stack" ref={seaBeatsRef}>
              {SEA_BEATS.map((beat) => (
                <article key={beat.title.en} className="hairline-beat hairline-beat--dark">
                  {beat.metric && (
                    <div className="beat-metric beat-metric--dark">
                      <strong className="tabular">{beat.metric.value}</strong>
                      <span>{beat.metric.label[lang]}</span>
                    </div>
                  )}
                  <h3>{beat.title[lang]}</h3>
                  <p>{beat.body[lang]}</p>
                  <button
                    type="button"
                    className="inline-link inline-link--dark"
                    onClick={() => onOpenCase(beat.caseId)}
                  >
                    <span>{UI_COPY.sea.openCase[lang]}</span>
                    <ArrowUpRight size={15} strokeWidth={1.5} />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </div>

        {/* Act 6: Pure white Finale wipe revealed directly behind cargo jet wings */}
        <div className="finale-wipe-veil" ref={finaleVeilRef} aria-hidden="true">
          <div className="finale-wipe-preview" ref={finalePreviewRef}>
            <h2 className="editorial-chapter editorial-chapter--light">
              <strong>{UI_COPY.horizon.headingBold[lang]}</strong>
              <br />
              <span className="editorial-serif">{UI_COPY.horizon.headingSerif[lang]}</span>
            </h2>
            <p className="finale-wipe-sub">{UI_COPY.horizon.lead[lang]}</p>
          </div>
        </div>
      </div>
    </>
  );
}
