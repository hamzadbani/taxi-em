import { useEffect } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Services from './components/Services'
import Pricing from './components/Pricing'
import About from './components/About'
import Reviews from './components/Reviews'
import Contact from './components/Contact'
import ShareSection from './components/ShareSection'
import Footer from './components/Footer'
import ScrollProgress from './components/ScrollProgress'
import WelcomeAssistant from './components/WelcomeAssistant'
import SEO from './components/SEO'
import AOS from 'aos'
import './App.css'

function App() {
  useEffect(() => {
    document.body.classList.add('js-loaded');
  }, []);

  useEffect(() => {
    // Load AOS CSS asynchronously to avoid render-blocking (SEO)
    import('aos/dist/aos.css').then(() => {
      AOS.init({
        duration: 800,
        easing: 'ease-out-cubic',
        once: true,
        offset: 100,
        delay: 100,
      });
    });
  }, []);

  return (
    <>
      <SEO />
      <div className="app">
        <ScrollProgress />
        <WelcomeAssistant />
        <Navbar />
        <Hero />
        <About />
        <Reviews />
        <ShareSection />
        <Services />
        <Pricing />
        <Contact />
        <Footer />
      </div>
    </>
  )
}

export default App
