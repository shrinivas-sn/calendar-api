import Credit from './components/Credit';
import RelatedApis from './components/RelatedApis';
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import PlaygroundPage from './pages/PlaygroundPage';
import DocsPage from './pages/DocsPage';
import GuidesPage from './pages/GuidesPage';
import StatusPage from './pages/StatusPage';
import AboutPage from './pages/AboutPage';
import NotFoundPage from './pages/NotFoundPage';

export function AppContent() {
  return (
    <div className="flex flex-col min-h-dvh relative z-10">
      {/* Background Decorative Glows */}
      <div className="glow-backdrop">
        <div className="glow-circle-1"></div>
        <div className="glow-circle-2"></div>
      </div>

      {/* Navigation Bar */}
      <Navbar />

      {/* Main Routes */}
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/playground" element={<PlaygroundPage />} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="/guides" element={<GuidesPage />} />
          <Route path="/guides/:id" element={<GuidesPage />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      {/* Shared Footer */}
      <Credit />
      <RelatedApis />
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
