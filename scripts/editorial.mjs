// Reference-inspired cards. Content remains in src/content/.
export function editorialComponents({ escape, link, links, tags }) {
  const symbols = {
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    code: '<path d="M8 3H6v6l-2 3 2 3v6h2M16 3h2v6l2 3-2 3v6h-2"/>',
    desktop: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M8 21h8"/>',
    sparkle: '<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>',
  };
  const icon = name => `<svg class="card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">${symbols[name] || symbols.code}</svg>`;
  const awardMark = '<svg class="award-mark" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M20 2v36M2 20h36M7 7l26 26M7 33 33 7"/></svg>';

  return {
    research(items) {
      if (!items.length) return '';
      return `<div class="research-cards">${items.map(r => `<article class="research-card">
        <p class="research-meta">${[r.dates, r.field, r.status].filter(Boolean).map(value => `<span>${escape(value)}</span>`).join('')}</p>
        <h3>${escape(r.title)}</h3>
        <p class="pub-description">${escape(r.description)}</p>
        ${r.supervisor ? `<p class="research-supervisor"><strong>Supervisor:</strong> ${link(r.supervisor, r.supervisorUrl) || escape(r.supervisor)}${r.supervisorAffiliation ? `, ${escape(r.supervisorAffiliation)}` : ''}</p>` : ''}
        ${r.questions?.length || r.keywords?.length ? `<div class="research-notes">
          ${r.questions?.length ? `<details><summary>Questions guiding the study</summary><ol>${r.questions.map(q => `<li>${escape(q)}</li>`).join('')}</ol></details>` : ''}
          ${tags(r.keywords)}
        </div>` : ''}
        <div class="item-links">${links(r)}</div>
      </article>`).join('')}</div>`;
    },
    projects(items) {
      const tones = ['blue', 'sage', 'mustard', 'lavender'];
      return items.map((pr, i) => {
        const tone = tones.includes(pr.tone) ? pr.tone : tones[i % tones.length];
        return `<article class="project-item tone-${tone}" data-featured="${Boolean(pr.featured)}">
          <details class="project-expand">
            <summary><h3>
              <span class="project-category">${icon(pr.icon)}${escape(pr.category)}</span>
              ${escape(pr.title)}
              ${pr.subtitle ? `<span class="project-subtitle">${escape(pr.subtitle)}</span>` : ''}
            </h3></summary>
            <div class="project-expanded-content">
              ${pr.shortDescription ? `<p class="project-description">${escape(pr.shortDescription)}</p>` : ''}
              ${tags(pr.technologies)}
              ${pr.status ? `<p class="project-status">${escape(pr.status)}</p>` : ''}
              ${pr.fullDescription ? `<p>${escape(pr.fullDescription)}</p>` : ''}
              ${pr.highlights?.length ? `<ul>${pr.highlights.map(h => `<li>${escape(h)}</li>`).join('')}</ul>` : ''}
              <div class="item-links">${links(pr)}</div>
            </div>
          </details>
        </article>`;
      }).join('');
    },
    awards(items) {
      return `<div class="awards-editorial">${items.map(a => `<article class="award-entry">
        <div class="award-margin"><span class="award-date">${escape(a.year)}</span>${awardMark}</div>
        <div class="award-copy"><p class="eyebrow">${escape(a.category)}</p><h3>${escape(a.title)}</h3>
        <p class="award-organization">${escape(a.organization)}</p><p class="award-description">${escape(a.description)}</p>
        <div class="item-links">${link('View certificate', a.proofUrl)}</div></div></article>`).join('')}</div>`;
    },
  };
}
