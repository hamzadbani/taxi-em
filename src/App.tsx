import { useEffect, lazy, Suspense, useRef } from 'react'
import { PwaInstallPrompt } from './components/PwaInstallPrompt'
import { StickyBookCTA } from './components/StickyBookCTA'
import { Navbar } from './components/navbar'
import Hero from './components/Hero'
import Services from './components/Services'
import SEO from './components/SEO'
import LazyWhenVisible from './components/LazyWhenVisible'
import { SectionErrorBoundary } from './components/SectionErrorBoundary'
import { scrollToHashHref } from './lib/scroll-in-root'
import './App.css'

// Lazy load non-LCP UI to shrink main bundle
const ScrollProgress = lazy(() => import('./components/ScrollProgress'))
const WelcomeAssistant = lazy(() => import('./components/WelcomeAssistant'))

// Below-the-fold: load only when section is near viewport to improve "All Scripts Complete" time
const About = lazy(() => import('./components/About'))
const Reviews = lazy(() => import('./components/Reviews'))
const ShareSection = lazy(() => import('./components/ShareSection'))
const Pricing = lazy(() => import('./components/Pricing'))
const Contact = lazy(() => import('./components/Contact'))
const Footer = lazy(() => import('./components/Footer'))

function App() {
  const initialContactHashDone = useRef(false)

  useEffect(() => {
    const h = window.location.hash
    if (!h.startsWith('#contact') || initialContactHashDone.current) return
    initialContactHashDone.current = true
    queueMicrotask(() => scrollToHashHref(h))
  }, [])

  useEffect(() => {
    const t = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('react-ready'));
        }, 200);
      });
    });
    return () => cancelAnimationFrame(t);
  }, []);

  useEffect(() => {
    // Defer AOS until after load or first scroll so it doesn't delay "All Scripts Complete"
    const initAOS = () => {
      Promise.all([
        import('aos/dist/aos.css'),
        import('aos'),
      ]).then(([, aos]) => {
        const AOS = aos.default
        AOS.init({
          duration: 800,
          easing: 'ease-out-cubic',
          once: true,
          offset: 100,
          delay: 100,
        })
        AOS.refresh()
      });
    };
    const runAOS = () => (typeof requestIdleCallback !== 'undefined' ? requestIdleCallback(initAOS, { timeout: 3000 }) : setTimeout(initAOS, 500));
    if (document.readyState === 'complete') {
      runAOS();
    } else {
      window.addEventListener('load', runAOS, { once: true });
    }
  }, []);

  return (
    <>
      <SEO />
      <div className="app">
        <SectionErrorBoundary>
          <Suspense fallback={null}>
            <ScrollProgress />
            <WelcomeAssistant />
          </Suspense>
        </SectionErrorBoundary>
        <SectionErrorBoundary>
          <Navbar />
        </SectionErrorBoundary>
        <SectionErrorBoundary>
          <Hero />
        </SectionErrorBoundary>
        <LazyWhenVisible component={About} minHeight={700} />
        <LazyWhenVisible component={Reviews} minHeight={500} />
        <LazyWhenVisible component={ShareSection} minHeight={280} />
        <SectionErrorBoundary>
          <Services />
        </SectionErrorBoundary>
        <LazyWhenVisible component={Pricing} minHeight={600} />
        <SectionErrorBoundary>
          <Suspense
            fallback={
              <div className="contact-suspense-placeholder" style={{ minHeight: 700 }} aria-hidden />
            }
          >
            <Contact />
          </Suspense>
        </SectionErrorBoundary>
        <LazyWhenVisible component={Footer} minHeight={400} />
        <StickyBookCTA />
        <PwaInstallPrompt />
      </div>
    </>
  )
}

export default App
