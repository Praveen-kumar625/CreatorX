/* Author: Praveen Kumar Jayswal */
import { API_BASE } from '../api/client';
import React from 'react';
import { Link } from 'react-router-dom';
import {
  Target, Search, PenLine, Palette, Mic, Clapperboard, Rocket, Users,
} from 'lucide-react';
import { useI18n } from '../i18n';
import BrandMark from '../components/BrandMark';
import AuthorCredit from '../components/AuthorCredit';
import useSetupStatus from '../hooks/useSetupStatus';

/**
 * Public marketing landing page — shown at root when not authenticated.
 * Goal: get visitors to sign up or book a demo.
 * Styling: token-based `.landing-*` classes in index.css (Figma design
 * system / Stitch prompt 1); icons are Lucide, never emoji.
 */
export default function LandingPage() {
  const { t } = useI18n();
  const { status: setupStatus, setupRequired } = useSetupStatus();

  const agents = [
    { Icon: Target, name: t('nav.conductor'), desc: t('landing.agent_strategy_desc') },
    { Icon: Search, name: 'Research', desc: t('landing.agent_research_desc') },
    { Icon: PenLine, name: t('landing.agent_writer'), desc: t('landing.agent_writer_desc') },
    { Icon: Palette, name: t('landing.agent_visual'), desc: t('landing.agent_visual_desc') },
    { Icon: Mic, name: t('landing.agent_voice'), desc: t('landing.agent_voice_desc') },
    { Icon: Clapperboard, name: t('landing.agent_video'), desc: t('landing.agent_video_desc') },
    { Icon: Rocket, name: t('landing.agent_publisher'), desc: t('landing.agent_publisher_desc') },
    { Icon: Users, name: t('landing.agent_discovery'), desc: t('landing.agent_discovery_desc') },
  ];

  const steps = [
    { step: '1', title: t('landing.step1_title'), desc: t('landing.step1_desc') },
    { step: '2', title: t('landing.step2_title'), desc: t('landing.step2_desc') },
    { step: '3', title: t('landing.step3_title'), desc: t('landing.step3_desc') },
    { step: '4', title: t('landing.step4_title'), desc: t('landing.step4_desc') },
  ];

  return (
    <div className="landing">
      <div className="author-side-rail" aria-hidden="true">
        <span>Praveen Kumar Jayswal</span><i>PKJ</i><span>Author of CreatorX</span>
      </div>
      {/* Top nav */}
      <header className="landing-nav">
        <span className="landing-brand">
          <BrandMark size="sm" />
          <span className="brand-wordmark">CreatorX</span>
        </span>
        <nav className="landing-nav-links" aria-label="CreatorX">
          <a className="landing-nav-link" href="https://github.com/Praveen-kumar625/CreatorX" target="_blank" rel="noopener noreferrer">{t('landing.github')}</a>
          <a className="landing-nav-link" href={`${API_BASE}/docs`} target="_blank" rel="noopener noreferrer">{t('landing.api_docs')}</a>
          <Link to="/login" className="btn btn-secondary btn-sm">{t('auth.sign_in')}</Link>
          {setupRequired
            ? <Link to="/login" className="btn btn-primary btn-sm">Create admin account</Link>
            : <Link to="/signup" className="btn btn-primary btn-sm">{t('landing.signup_with_code')}</Link>}
        </nav>
      </header>

      {/* Hero */}
      <section className="landing-hero">
        <span className="landing-badge">{t('landing.hero_badge')}</span>
        <h1>
          {t('landing.hero_title_line1')}<br />
          <span className="brand-wordmark">{t('landing.hero_title_line2')}</span>
        </h1>
        <p className="landing-hero-sub">{t('landing.hero_subtitle')}</p>
        <div className="author-hero-plate">
          <span className="author-plate-index">No. 001</span>
          <AuthorCredit variant="hero" label="Conceived, designed & built by" />
          <span className="author-plate-note">One name behind the whole ledger</span>
        </div>
        <div className="landing-cta-row">
          <Link to="/login" className="btn btn-primary landing-cta">
            {setupRequired ? 'Create admin account' : t('auth.sign_in')}
          </Link>
          <a href="https://github.com/Praveen-kumar625/CreatorX" target="_blank" rel="noopener noreferrer" className="btn btn-secondary landing-cta">
            {t('landing.star_on_github')}
          </a>
        </div>
      </section>

      {/* Agents grid */}
      <section className="landing-section">
        <h2>{t('landing.agents_title')}</h2>
        <p className="landing-section-sub">{t('landing.agents_subtitle')}</p>
        <div className="landing-agent-grid">
          {agents.map(({ Icon, name, desc }) => (
            <article key={name} className="landing-agent-card">
              <span className="landing-agent-icon" aria-hidden="true"><Icon size={22} /></span>
              <h3>{name}</h3>
              <p>{desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="landing-section">
        <h2>{t('landing.how_it_works')}</h2>
        <div className="landing-steps">
          {steps.map(s => (
            <div key={s.step} className="landing-step">
              <span className="landing-step-num" aria-hidden="true">{s.step}</span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <div className="author-marquee" aria-hidden="true">
        <div className="author-marquee-track">
          {Array.from({ length: 8 }).map((_, i) => <span key={i}>Praveen Kumar Jayswal <b>✦</b> CreatorX <b>✦</b> </span>)}
        </div>
        <div className="author-marquee-track author-marquee-track--reverse">
          {Array.from({ length: 8 }).map((_, i) => <span key={i}>Author · Designer · Builder · PKJ · </span>)}
        </div>
      </div>
      <footer className="landing-footer">
        <div className="landing-footer-links">
          <a href="https://github.com/Praveen-kumar625/CreatorX" target="_blank" rel="noopener noreferrer">{t('landing.github')}</a>
          <a href={`${API_BASE}/docs`} target="_blank" rel="noopener noreferrer">{t('landing.api_docs')}</a>
          <a href="https://github.com/Praveen-kumar625/CreatorX/issues" target="_blank" rel="noopener noreferrer">{t('landing.contact')}</a>
        </div>
        <AuthorCredit variant="footer" label="Designed & built by" />
        <p className="author-colophon">Set in ink, chartreuse &amp; conviction — signed <span>Praveen Kumar Jayswal</span></p>
        {t('landing.mit_footer', { year: new Date().getFullYear() })}
      </footer>
    </div>
  );
}
