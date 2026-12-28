import React, { useState } from 'react';
import about from '../content/about.json';
import identity from '../content/identity.json';

export default function AboutPage() {
  const { person, contact, project, portfolio = [] } = identity;
  const [selectedId, setSelectedId] = useState(contact.categories[0]?.id || 'bug');
  const selected = contact.categories.find((c) => c.id === selectedId) || contact.categories[0];

  const subject = encodeURIComponent(`[${project.slug}] ${selected.label}`);
  const body = encodeURIComponent(selected.fields.map((f) => `${f}:\n\n`).join(''));
  const mailHref = `mailto:${contact.primaryEmail}?subject=${subject}&body=${body}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <article className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-5 sm:p-8 shadow-xl max-w-4xl break-words">
        <header className="border-b border-slate-800/80 pb-5 mb-6">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
            {`About ${project.name}`}
          </h1>
          <p className="text-slate-300 text-base sm:text-lg leading-relaxed">{about.summary}</p>
        </header>

        <div className="space-y-7 text-slate-300 text-sm sm:text-base leading-relaxed">
          <section>
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-2.5">Why this API exists</h2>
            <p className="mb-2.5">{about.problem}</p>
            <p>{about.whyBuilt}</p>
          </section>

          <section>
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-2.5">Who it is for</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              {about.audiences.map((audience) => (
                <li key={audience}>{audience}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-2.5">How the data is made</h2>
            <p className="mb-2.5">{about.howMade}</p>
            <p>
              {'Source: '}
              {project.sourceUrl ? (
                <a
                  href={project.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-saffron-400 hover:text-saffron-300 underline underline-offset-2"
                >
                  {project.sourceName}
                </a>
              ) : (
                project.sourceName
              )}
              {project.sourceLicense ? ` — ${project.sourceLicense}` : ''}
            </p>
          </section>

          {Array.isArray(project.notProvided) && project.notProvided.length > 0 ? (
            <section>
              <h2 className="text-xl sm:text-2xl font-bold text-white mb-2.5">What it does not cover</h2>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
                {project.notProvided.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <section>
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-2.5">Who built it</h2>
            <p>
              Built and maintained by{' '}
              <a
                href={person.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-saffron-400 hover:text-saffron-300 underline underline-offset-2"
              >
                {person.name}
              </a>
              . The source code is public on{' '}
              <a
                href={project.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="text-saffron-400 hover:text-saffron-300 underline underline-offset-2"
              >
                GitHub
              </a>
              .
            </p>
          </section>

          <section>
            <h2 id="contact" className="text-xl sm:text-2xl font-bold text-white mb-2.5">
              Contact and feedback
            </h2>
            <p className="mb-3">
              Choose a topic to pre-fill the email with the details needed to help, or report bugs publicly on GitHub.
            </p>

            <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Contact topics">
              {contact.categories.map((cat) => {
                const active = selected.id === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedId(cat.id)}
                    className={`px-3.5 py-2 rounded-lg border text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-saffron-500 border-saffron-500 text-slate-950'
                        : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-saffron-500/70'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5">
              <p className="font-medium text-white mb-1">{selected.when}</p>
              <p className="text-sm text-slate-400 mb-4">{`Include: ${selected.fields.join(' · ')}`}</p>
              <div className="flex flex-wrap items-center gap-3 sm:gap-5 mb-3">
                <a
                  className="inline-flex items-center px-4 py-2 rounded-lg bg-saffron-500 hover:bg-saffron-400 active:bg-saffron-600 text-slate-950 font-bold text-sm"
                  href={mailHref}
                >
                  {`Email ${contact.primaryEmail}`}
                </a>
                <a
                  href={`${project.repo}/issues`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-saffron-400 hover:text-saffron-300 underline underline-offset-2"
                >
                  Open a GitHub issue
                </a>
              </div>
              <p className="text-sm text-slate-400 m-0">
                Backup email:{' '}
                <a
                  href={`mailto:${contact.secondaryEmail}`}
                  className="text-slate-200 hover:text-saffron-400 underline underline-offset-2"
                >
                  {contact.secondaryEmail}
                </a>
              </p>
            </div>
          </section>

          {portfolio.length > 0 ? (
            <section id="more-apis" aria-labelledby="more-apis-title">
              <h2 id="more-apis-title" className="text-xl sm:text-2xl font-bold text-white mb-2.5">
                {`More free India data APIs by ${person.name}`}
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
                {portfolio.map((p) => (
                  <li key={p.portal}>
                    <a
                      href={p.portal}
                      className="text-saffron-400 hover:text-saffron-300 underline underline-offset-2"
                    >
                      {p.name}
                    </a>
                    {` — ${p.oneLiner}${p.category ? ` (${p.category})` : ''}`}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <p className="text-sm text-slate-400 mt-6 mb-0">{`Last updated: ${about.updated}`}</p>
      </article>
    </div>
  );
}
