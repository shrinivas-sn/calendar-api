import React from 'react';
import { Link } from 'react-router-dom';
import identity from '../content/identity.json';

export default function Footer() {
  const { person, project } = identity;

  return (
    <footer className="border-t border-slate-900 bg-slate-950/80 py-4 mt-8 text-sm text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
          <div className="flex flex-col gap-1 max-w-3xl min-w-0">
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

          <nav className="flex flex-wrap gap-x-5" aria-label="Footer navigation">
            <Link to="/about" className="py-1.5 text-slate-300 hover:text-saffron-400 transition-colors">
              About &amp; contact
            </Link>
            <a href={project.repo} target="_blank" rel="noopener noreferrer" className="py-1.5 text-slate-300 hover:text-saffron-400 transition-colors">
              Source on GitHub
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
