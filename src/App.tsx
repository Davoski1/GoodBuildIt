import React, { useMemo } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Footer } from './components/Footer';
import { RegistrationPage } from './pages/RegistrationPage';

const whatsappCommunityUrl = 'https://chat.whatsapp.com/Fnj14GKHLsh2wNkGCQjRmZ?s=cl&p=a&iam=2';

const MainPage: React.FC<{ registrationUrl: string; communityUrl: string }> = ({
  registrationUrl,
  communityUrl,
}) => (
  <div style={{ position: 'relative', overflowX: 'hidden', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
    {/* Ambient background glows */}
    <div className="ambient-glow" style={{ top: '-100px', left: '50%', transform: 'translateX(-50%)' }} />

    <Header />
    <main style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
      <Hero registrationUrl={registrationUrl} communityUrl={communityUrl} />
    </main>
    <Footer />
  </div>
);

export const App: React.FC = () => {
  // Extract and construct attribution referral URL
  const registrationUrl = useMemo(() => {
    const baseFormUrl = 'https://fjpal2fsois0.jp.larksuite.com/share/base/form/shrjpIGaxxiqYdAo1G92c0z8VSf';

    if (typeof window === 'undefined') return baseFormUrl;

    const urlParams = new URLSearchParams(window.location.search);
    const promoterRef = urlParams.get('ref') || urlParams.get('promoter') || '';

    if (promoterRef) {
      try {
        localStorage.setItem('goodbuild_referrer', promoterRef);
      } catch (e) {
        // Safe localStorage fallback
      }
      return `${baseFormUrl}?prefill_Referral%20code=${encodeURIComponent(promoterRef)}&hide_Referral%20code=1`;
    }

    try {
      const savedRef = localStorage.getItem('goodbuild_referrer');
      if (savedRef) {
        return `${baseFormUrl}?prefill_Referral%20code=${encodeURIComponent(savedRef)}&hide_Referral%20code=1`;
      }
    } catch (e) {
      // Safe localStorage fallback
    }

    return baseFormUrl;
  }, []);

  const landingElement = (
    <MainPage registrationUrl={registrationUrl} communityUrl={whatsappCommunityUrl} />
  );

  return (
    <Routes>
      <Route path="/" element={landingElement} />
      <Route path="/scholarship" element={landingElement} />
      <Route
        path="/registration"
        element={<RegistrationPage registrationUrl={registrationUrl} />}
      />
      <Route path="*" element={landingElement} />
    </Routes>
  );
};

export default App;
