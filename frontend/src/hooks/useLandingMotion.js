import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText)

const EASE = 'power3.out'

// Text that rises out of a mask. The class puts .lp-split-mask on each mask, whose padding
// (see LandingPage.css) keeps it from cutting off descenders and tightly spaced letters.
// The text starts far enough down to clear that padding too.
const MASK_CLASS = 'lp-split'
const MASKED_Y = 140

// All of the landing page's motion: smooth scrolling, the hero intro, scroll reveals, the
// pinned pipeline, and pointer effects. Nothing runs for visitors who prefer reduced motion,
// so the page is fully readable without it (every animation starts from the visible state).
// The pinned pipeline and pointer effects are desktop only. Returns a ref holding the
// ScrollSmoother (null when it isn't running) so section links can scroll through it.
//
// One gsap.matchMedia owns everything, created and reverted in a layout effect (before
// paint, so the hero never flashes). It isn't nested in another GSAP context: nesting it
// made the revert on leaving the page recurse until the stack overflowed.
export function useLandingMotion(scope) {
  const smoother = useRef(null)

  useLayoutEffect(() => {
    const q = gsap.utils.selector(scope)
    const header = q('.lp-header')[0]
    const mm = gsap.matchMedia(scope.current)

    mm.add(
      {
        motion: '(prefers-reduced-motion: no-preference)',
        desktop: '(min-width: 900px)',
        finePointer: '(hover: hover) and (pointer: fine)',
      },
      (context) => {
        const { motion, desktop, finePointer } = context.conditions

        // A solid header once the page has moved; with or without motion.
        ScrollTrigger.create({
          start: 'top+=8 top',
          end: 'max',
          onToggle: (self) => header.classList.toggle('is-scrolled', self.isActive),
        })
        if (!motion) return undefined

        // Smooth scroll comes first: ScrollTriggers created after it use its scroller.
        smoother.current = ScrollSmoother.create({
          wrapper: q('#smooth-wrapper')[0],
          content: q('#smooth-content')[0],
          smooth: 1.1,
          effects: true,
          smoothTouch: false,
        })

        // Created in page order: a ScrollTrigger works out where it starts from what's above
        // it, including the extra scroll the pinned pipeline adds. Anything below the pin that
        // was created before it would start too early.
        const removeListeners = []
        heroIntro(q)
        headerAutoHide(header)
        marquee(q)
        statement(q)
        if (desktop) {
          removeListeners.push(heroTilt(q))
          removeListeners.push(pipeline(q))
        } else {
          pipelineList(q)
        }
        sectionTitles(q)
        features(q)
        stairs(q)
        closingCta(q)
        if (finePointer) removeListeners.push(magnetic(q))

        return () => {
          removeListeners.forEach((remove) => remove())
          smoother.current = null
        }
      },
    )

    return () => {
      mm.revert()
      // ScrollSmoother sizes the body to the page; other pages need it back to normal.
      document.body.style.removeProperty('height')
      document.body.style.removeProperty('scroll-behavior')
    }
  }, [scope])

  return smoother
}

// Headline words rise out of a mask, then the copy, buttons, preview, and chips follow.
function heroIntro(q) {
  const split = SplitText.create(q('.lp-hero-title'), { type: 'words', mask: 'words', wordsClass: MASK_CLASS })
  gsap
    .timeline({ defaults: { ease: EASE } })
    .from(q('.lp-hero-eyebrow'), { y: 16, autoAlpha: 0, duration: 0.6 })
    .from(split.words, { yPercent: MASKED_Y, duration: 1, stagger: 0.07 }, '<0.1')
    .from([q('.lp-hero-text'), q('.lp-hero-actions')], { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.1 }, '-=0.6')
    .from(q('.lp-stage'), { y: 140, autoAlpha: 0, duration: 1.3, ease: 'expo.out' }, '-=0.7')
    .from(q('.lp-chip'), { scale: 0.6, autoAlpha: 0, duration: 0.7, stagger: 0.12, ease: 'back.out(1.8)' }, '-=0.8')

  // The preview starts tilted back and lies flat as it scrolls into view.
  gsap.fromTo(
    q('.lp-preview'),
    { rotateX: 16, scale: 0.94 },
    {
      rotateX: 0,
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: q('.lp-stage')[0], start: 'top 80%', end: 'top 15%', scrub: true },
    },
  )
}

// The preview turns slightly toward the pointer.
function heroTilt(q) {
  const hero = q('.lp-hero')[0]
  const turn = gsap.quickTo(q('.lp-preview'), 'rotateY', { duration: 0.8, ease: 'power3' })
  const shift = gsap.quickTo(q('.lp-chip'), 'x', { duration: 1, ease: 'power3' })
  const onMove = (event) => {
    const x = event.clientX / window.innerWidth - 0.5
    turn(x * 8)
    shift(x * -24)
  }
  const onLeave = () => {
    turn(0)
    shift(0)
  }
  hero.addEventListener('pointermove', onMove)
  hero.addEventListener('pointerleave', onLeave)
  return () => {
    hero.removeEventListener('pointermove', onMove)
    hero.removeEventListener('pointerleave', onLeave)
  }
}

// Hides the header while scrolling down and brings it back on the way up.
function headerAutoHide(header) {
  const show = gsap.to(header, { yPercent: -130, duration: 0.35, ease: 'power2.out', paused: true }).reverse()
  ScrollTrigger.create({
    start: 'top+=240 top',
    end: 'max',
    onUpdate: (self) => (self.direction === 1 ? show.play() : show.reverse()),
    onLeaveBack: () => show.reverse(),
  })
}

// An endless band of stages that speeds up with the scroll.
function marquee(q) {
  const loop = gsap.to(q('.lp-marquee-track'), { xPercent: -50, duration: 40, ease: 'none', repeat: -1 })
  // Once the scroll stops, the band eases back to its resting speed.
  const settle = gsap.delayedCall(0.25, () =>
    gsap.to(loop, { timeScale: 1, duration: 1.2, ease: 'power2.out', overwrite: true }),
  )
  ScrollTrigger.create({
    trigger: q('.lp-marquee')[0],
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => {
      const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 250, 6)
      gsap.to(loop, { timeScale: boost, duration: 0.2, overwrite: true })
      settle.restart(true)
    },
  })
}

// The problem statement lights up word by word as it scrolls through.
function statement(q) {
  const split = SplitText.create(q('.lp-statement-text'), { type: 'words' })
  gsap.fromTo(
    split.words,
    { opacity: 0.14 },
    {
      opacity: 1,
      ease: 'none',
      stagger: 0.1,
      scrollTrigger: { trigger: q('.lp-statement-text')[0], start: 'top 80%', end: 'bottom 50%', scrub: true },
    },
  )
}

// Section titles rise in by line when they reach the viewport.
function sectionTitles(q) {
  q('.lp-section-title').forEach((title) => {
    const split = SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: MASK_CLASS })
    gsap.from(split.lines, {
      yPercent: MASKED_Y,
      duration: 1,
      stagger: 0.1,
      ease: EASE,
      scrollTrigger: { trigger: title, start: 'top 85%' },
    })
  })
}

// Pinned on desktop: one application moves through every stage as the page scrolls.
// Each stage fades the old status and date out before the new ones come in, then holds.
function pipeline(q) {
  const section = q('.lp-pipeline')[0]
  const items = q('.lp-pipeline-item')
  const statuses = q('.lp-app-status')
  const dates = q('.lp-app-date')
  const dots = q('.lp-app-track-dot')
  const fill = q('.lp-app-track-fill')
  const last = statuses.length - 1
  const DIM = 0.32

  // Scale the content down on screens too short to hold it, so all five stages and the card
  // stay on screen while pinned. Re-measured whenever ScrollTrigger refreshes (e.g. resize).
  const inner = q('.lp-pipeline-inner')[0]
  const fit = () => {
    inner.style.setProperty('--fit', '1')
    const style = getComputedStyle(section)
    const room = window.innerHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
    inner.style.setProperty('--fit', Math.min(1, room / inner.offsetHeight).toFixed(3))
  }
  fit()
  ScrollTrigger.addEventListener('refreshInit', fit)

  gsap.set(items.slice(1), { opacity: DIM })

  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => `+=${window.innerHeight * last * 0.8}`,
      pin: true,
      scrub: 0.6,
      invalidateOnRefresh: true,
      refreshPriority: 1,
    },
  })

  tl.to({}, { duration: 0.3 })
  for (let i = 1; i <= last; i += 1) {
    const out = [statuses[i - 1], dates[i - 1]]
    const next = [statuses[i], dates[i]]
    tl.to(out, { autoAlpha: 0, y: -14, duration: 0.35, ease: 'power2.in' })
      .fromTo(next, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' })
      .to(items[i - 1], { opacity: DIM, duration: 0.5 }, '<-0.35')
      .to(items[i], { opacity: 1, duration: 0.5 }, '<')
      .to(fill, { scaleX: i / last, duration: 0.7 }, '<')
      .to(dots[i], { backgroundColor: '#2563eb', borderColor: '#2563eb', duration: 0.2 }, '>-0.15')
      .to({}, { duration: 0.6 })
  }

  return () => {
    ScrollTrigger.removeEventListener('refreshInit', fit)
    inner.style.removeProperty('--fit')
  }
}

// Below the desktop breakpoint the stages are a plain list that slides in.
function pipelineList(q) {
  q('.lp-pipeline-item').forEach((item) => {
    gsap.from(item, { y: 40, autoAlpha: 0, duration: 0.8, ease: EASE, scrollTrigger: { trigger: item, start: 'top 88%' } })
  })
}

// Bento tiles rise in, then their small visuals play.
function features(q) {
  // gsap.from with a scrollTrigger hides each tile right away, so it never shows before
  // it animates in. (ScrollTrigger.batch didn't, which made the tiles appear twice.)
  q('.lp-tile').forEach((tile, index) => {
    gsap.from(tile, {
      y: 80,
      autoAlpha: 0,
      duration: 1,
      delay: (index % 2) * 0.12,
      ease: EASE,
      scrollTrigger: { trigger: tile, start: 'top 88%' },
    })
  })

  const trigger = { trigger: q('.lp-bento')[0], start: 'top 70%' }
  gsap.from(q('.lp-mini-row'), { x: -30, autoAlpha: 0, duration: 0.7, stagger: 0.12, ease: EASE, delay: 0.3, scrollTrigger: trigger })
  gsap.from(q('.lp-mini-dates .lp-countdown'), {
    scale: 0.6,
    autoAlpha: 0,
    duration: 0.6,
    stagger: 0.1,
    ease: 'back.out(2)',
    delay: 0.4,
    scrollTrigger: trigger,
  })
  gsap.from(q('.lp-bar-fill'), {
    width: 0,
    duration: 1.4,
    stagger: 0.1,
    ease: 'expo.out',
    scrollTrigger: { trigger: q('.lp-mini-bars')[0], start: 'top 85%' },
  })
}

// The three steps climb into place one after another, like the logo.
function stairs(q) {
  gsap.from(q('.lp-stair'), {
    y: 140,
    autoAlpha: 0,
    duration: 1.1,
    stagger: 0.18,
    ease: 'expo.out',
    scrollTrigger: { trigger: q('.lp-stairs')[0], start: 'top 80%' },
  })
}

// The blue panel opens out to the edges as it scrolls in, then its text rises.
function closingCta(q) {
  const cta = q('.lp-cta')[0]
  gsap.fromTo(
    cta,
    { clipPath: 'inset(10% 8% 10% 8% round 48px)' },
    {
      clipPath: 'inset(0% 0% 0% 0% round 0px)',
      ease: 'none',
      scrollTrigger: { trigger: q('.lp-cta-section')[0], start: 'top 90%', end: 'top 20%', scrub: true },
    },
  )
  const split = SplitText.create(q('.lp-cta-title'), { type: 'words,chars', mask: 'chars', charsClass: MASK_CLASS })
  gsap.from(split.chars, {
    yPercent: MASKED_Y,
    duration: 0.9,
    stagger: 0.025,
    ease: EASE,
    scrollTrigger: { trigger: cta, start: 'top 55%' },
  })
}

// Primary buttons lean toward the pointer and settle back when it moves away.
// - One quickTo per axis drives every movement (following and returning), so no two
//   tweens ever fight over the button.
// - The pull is measured from the button's resting box plus a margin, listened for on its
//   whole section: the button sliding under the cursor can't trigger leave/enter flicker.
const PULL = 0.25
const REACH = 28

function magnetic(q) {
  const cleanups = q('.lp-magnetic').map((button) => {
    const area = button.closest('section') ?? button.parentElement
    const toX = gsap.quickTo(button, 'x', { duration: 0.28, ease: 'power3.out' })
    const toY = gsap.quickTo(button, 'y', { duration: 0.28, ease: 'power3.out' })

    const onMove = (event) => {
      const rect = button.getBoundingClientRect()
      // Where the button sits without its current offset.
      const left = rect.left - gsap.getProperty(button, 'x')
      const top = rect.top - gsap.getProperty(button, 'y')
      const dx = event.clientX - (left + rect.width / 2)
      const dy = event.clientY - (top + rect.height / 2)
      const near = Math.abs(dx) <= rect.width / 2 + REACH && Math.abs(dy) <= rect.height / 2 + REACH
      toX(near ? dx * PULL : 0)
      toY(near ? dy * PULL : 0)
    }
    const onLeave = () => {
      toX(0)
      toY(0)
    }

    area.addEventListener('pointermove', onMove)
    area.addEventListener('pointerleave', onLeave)
    return () => {
      area.removeEventListener('pointermove', onMove)
      area.removeEventListener('pointerleave', onLeave)
    }
  })
  return () => cleanups.forEach((cleanup) => cleanup())
}
