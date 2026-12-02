import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import identity from '../content/identity.json';

export default function Footer() {
  const { person, project } = identity;
  const handleLogoClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-slate-900 bg-slate-950/80 py-8 mt-8 text-sm text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] gap-6 md:gap-10 items-start">
          <div className="flex flex-col gap-2 max-w-2xl min-w-0">
            <NavLink to="/" onClick={handleLogoClick} className="inline-flex items-center gap-2 group hover:opacity-90 transition-opacity duration-200 w-fit">
              <img src="/images/favicon.svg" alt="Calendar API Logo" width="28" height="28" loading="lazy" className="w-7 h-7 object-contain" />
              <span className="font-display font-bold text-slate-200">Calendar API</span>
            </NavLink>
            <p className="font-semibold text-slate-200">
              Built and maintained by{' '}
              <a href={person.url} className="text-saffron-400 hover:text-saffron-300 underline underline-offset-2">
                {person.name}
              </a>
            </p>
            <p className="text-slate-400 leading-relaxed">
              Source: National Portal of India holiday calendars. Released under the MIT License; open-source holiday API for India.
            </p>
          </div>

          <nav className="min-w-[11.5rem]" aria-label="Footer navigation">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-200">Resources</p>
            <ul className="list-none m-0 p-0 flex flex-wrap md:flex-col gap-x-5 gap-y-1.5">
              <li>
                <Link to="/about" className="text-slate-300 hover:text-saffron-400 transition-colors">
                  About &amp; contact
                </Link>
              </li>
              <li>
                <Link to="/playground" className="text-slate-300 hover:text-saffron-400 transition-colors">
                  Playground
                </Link>
              </li>
              <li>
                <Link to="/docs" className="text-slate-300 hover:text-saffron-400 transition-colors">
                  Docs
                </Link>
              </li>
              <li>
                <Link to="/guides" className="text-slate-300 hover:text-saffron-400 transition-colors">
                  Guides
                </Link>
              </li>
              <li>
                <Link to="/status" className="text-slate-300 hover:text-saffron-400 transition-colors">
                  Status
                </Link>
              </li>
              <li>
                <a href={project.repo} target="_blank" rel="noopener noreferrer" className="text-slate-300 hover:text-saffron-400 transition-colors">
                  Source on GitHub
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
