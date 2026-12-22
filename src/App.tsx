import { lazy, Suspense, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { MagazinesSection } from './components/MagazinesSection';
import { Navbar } from './components/Navbar';
import { ServicesSection } from './components/ServicesSection';
import { Sidebar } from './components/Sidebar';
import { SubscriptionSection } from './components/SubscriptionSection';
import { useLanguage } from './i18n/LanguageContext';
import { PortfolioSection } from './components/PortfolioSection';
import { AdminRoute } from './components/AdminRoute';
import { Seo } from './components/Seo';
import { recordAnalyticsEvent } from './firebase/publicLeads';

const AdminPanel = lazy(() => import('./components/AdminPanel').then((module) => ({ default: module.AdminPanel })));
const QuoteModal = lazy(() => import('./components/QuoteModal').then((module) => ({ default: module.QuoteModal })));
const MagazinesLibraryModal = lazy(() => import('./components/MagazinesLibraryModal').then((module) => ({ default: module.MagazinesLibraryModal })));
const NewsModal = lazy(() => import('./components/InformationModal').then((module) => ({ default: module.NewsModal })));


const trackedSections = ['inicio', 'sobre', 'revistas', 'servicos', 'portfolio', 'subscricao', 'contactos'];

function AboutSection() {
  const { t } = useLanguage();

  return (
    <section id="sobre" className="border-b border-slate-200 bg-white py-20 sm:py-28">
      <div className="container-shell grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
        <div>
          <span className="eyebrow">{t.about.eyebrow}</span>
          <h2 className="section-title mt-5">{t.about.titleA} <span className="text-agriGreen">{t.about.titleB}</span></h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-[24px] bg-agriDark p-6 text-white sm:translate-y-8"><p className="font-display text-4xl font-extrabold tracking-[-0.07em] text-agriGreen">01</p><h3 className="mt-8 font-display text-xl font-extrabold tracking-[-0.04em]">{t.about.card1Title}</h3><p className="mt-3 text-sm leading-6 text-white/58">{t.about.card1Text}</p></div>
          <div className="rounded-[24px] bg-agriMint p-6 text-agriDark"><p className="font-display text-4xl font-extrabold tracking-[-0.07em] text-agriGreen">02</p><h3 className="mt-8 font-display text-xl font-extrabold tracking-[-0.04em]">{t.about.card2Title}</h3><p className="mt-3 text-sm leading-6 text-agriDark/60">{t.about.card2Text}</p></div>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const { language } = useLanguage();
  const [isAdminRoute, setIsAdminRoute] = useState(() => window.location.pathname === '/admin');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteService, setQuoteService] = useState<string | undefined>();
  const [activeSection, setActiveSection] = useState('inicio');
  const [magazinesLibraryOpen, setMagazinesLibraryOpen] = useState(false);
  const [informationOpen, setInformationOpen] = useState(false);


  useEffect(() => {
    const handleNavigation = () => setIsAdminRoute(window.location.pathname === '/admin');
    window.addEventListener('popstate', handleNavigation);
    return () => window.removeEventListener('popstate', handleNavigation);
  }, []);

  useEffect(() => {
    if (isAdminRoute) return undefined;
    const observers = trackedSections.map((id) => {
      const element = document.getElementById(id);
      if (!element) return null;
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) setActiveSection(id);
      }, { rootMargin: '-38% 0px -52% 0px' });
      observer.observe(element);
      return observer;
    });
    return () => observers.forEach((observer) => observer?.disconnect());
  }, [isAdminRoute]);

  useEffect(() => {
    if (!isAdminRoute) void recordAnalyticsEvent({ eventType: 'page_view', language }).catch(() => undefined);
  }, [isAdminRoute, language]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen || quoteOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawerOpen, quoteOpen]);

  const openQuote = (service?: string) => {
    setQuoteService(service);
    setQuoteOpen(true);
  };

  const leaveAdmin = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
  };

  if (isAdminRoute) return <><Seo title="Administração — AgriMag" description="Área reservada de administração da plataforma AgriMag." path="/admin" indexable={false} /><AdminRoute onBack={leaveAdmin}><Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#061f25] text-agriGreen">A carregar o painel...</div>}><AdminPanel onBack={leaveAdmin} /></Suspense></AdminRoute></>;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Seo
        title="AgriMag — Agronegócios de Moçambique"
        description="A primeira revista e plataforma de agronegócios de Moçambique: informação, consultoria, gestão de projectos e eventos para transformar o sector."
        path="/"
      />
      <Navbar activeSection={activeSection} onOpenMenu={() => setDrawerOpen(true)} onRequestQuote={() => openQuote()} />
      <Sidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} onRequestQuote={() => openQuote()} />
      <main>
        <Hero
          onRequestQuote={() => openQuote()}
          onExploreMagazines={() => setMagazinesLibraryOpen(true)}
          onInformation={() => setInformationOpen(true)}
        />
        <AboutSection />
        <ServicesSection onRequestQuote={openQuote} />
        <MagazinesSection />
        <PortfolioSection onRequestQuote={() => openQuote()} />
        <SubscriptionSection />
      </main>
      <Footer />
      <Suspense fallback={null}>
        <QuoteModal open={quoteOpen} service={quoteService} onClose={() => setQuoteOpen(false)} />
        <MagazinesLibraryModal open={magazinesLibraryOpen} onClose={() => setMagazinesLibraryOpen(false)} />
        <NewsModal open={informationOpen} onClose={() => setInformationOpen(false)} />
      </Suspense>
    </div>
  );
}
