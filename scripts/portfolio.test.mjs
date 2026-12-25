import test from 'node:test';
import assert from 'node:assert/strict';
import seed from '../src/content/index.js';
import { readFileSync } from 'node:fs';
import { render, validate } from './render.mjs';
import { resolveProfile } from './profile.mjs';
test('personal content, hidden research, and internal links', () => {
  const html = render(seed);
  assert.match(html, /<h1>MD\. Habibur Rahman Jesan<\/h1>/);
  assert.match(html, /Minhajul Islam Rana Khan, SM Shaqib, Mir Siam, <strong>MD\. Habibur Rahman Jesan<\/strong>, Sharun Akter Khushbu, Mr\. Abdus Sattar/);
  assert.match(html, /Undergraduate thesis/);
  assert.match(html, /src="assets\/profile.jpg"/);
  assert.match(html, /MAYA AI/);
  assert.match(html, /Victory Day Quiz/);
  assert.match(html, /Rank 67/);
  assert.doesNotMatch(html, /Boise State|5,000|verificationNotes|Provisional investigation/);
  assert.doesNotMatch(html, /href=""/);
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  for (const match of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(match[1]), match[1]);
});
test('email actions use the primary address and the footer lists each address once', () => {
  const html = render(seed);
  const primary = 'jesan.personal@gmail.com';
  const university = 'rahman241-15-628@diu.edu.bd';
  const emails = section => [...section.matchAll(/href="mailto:([^"]+)"/g)].map(match => match[1]);
  const [page, footer] = html.split('<footer id="contact"');
  assert.deepEqual(emails(page), [primary, primary]);
  assert.deepEqual(emails(footer), [primary, university]);
  assert.ok(footer.includes(`Email: <a href="mailto:${primary}">${primary}</a>`));
  assert.ok(footer.includes(`DIU email: <a href="mailto:${university}">${university}</a>`));
});

test('Google Scholar and Paper links open their own destinations', () => {
  const html = render(seed);
  const scholar = 'href="https://scholar.google.com/citations?user=LiG-uCYAAAAJ&amp;hl=en"';
  assert.equal(html.split(scholar).length - 1, 2);
  assert.match(html, /href="https:\/\/easychair\.org\/publications\/paper\/LhFjW"[^>]*>Paper<\/a>/);
  assert.doesNotMatch(html, /href="https:\/\/scholar\.google\.com\/"/);
});

test('new entries, visibility, author order and optional links', () => {
  const d = structuredClone(seed);
  d.publications.push({ ...d.publications[0], id: 'new-paper', title: 'New <Paper>', authorsVerified: true, authors: [{ name: 'First Author', isMe: false }, { name: 'Jesan', isMe: true }], paperUrl: 'https://example.com/paper' });
  d.projects.push({ id: 'new-project', title: 'New project', visible: true });
  d.achievements.push({ id: 'new-award', title: 'New award', organization: 'Organizer', description: 'Award details', year: 2027 });
  d.projects[0].visible = false;
  const html = render(d);
  assert.match(html, /First Author, <strong>Jesan<\/strong>/);
  assert.match(html, /New &lt;Paper&gt;/);
  assert.match(html, /href="https:\/\/example.com\/paper"/);
  assert.match(html, /New project/);
  assert.match(html, /New award/);
  assert.doesNotMatch(html, /Smart Academic Task Manager/);
});
test('all collections can be empty', () => {
  const d = structuredClone(seed);
  for (const key in d) if (Array.isArray(d[key])) d[key] = [];
  assert.match(render(d), /No publications to display/);
  assert.match(render(d), /No projects to display/);
});
test('invalid data produces actionable errors', () => {
  const d = structuredClone(seed);
  d.publications[0].authorsVerified = true;
  d.publications[0].authors = [];
  assert.throws(() => validate(d), /verified author list/);
  d.publications[0].authorsVerified = false;
  d.projects[0].repositoryUrl = 'javascript:alert(1)';
  assert.throws(() => validate(d), /https/);
});

test('education and achievements can be added, ordered and hidden', () => {
  const data = structuredClone(seed);
  data.education.push({ id: 'future-entry', title: 'Example qualification', organization: 'Example university', dates: '2028', description: 'Example only', displayOrder: 0, visible: true });
  const html = render(data);
  assert.ok(html.indexOf('Example qualification') < html.indexOf('<h3>B.Sc.'));
  data.education.at(-1).visible = false;
  assert.doesNotMatch(render(data), /Example qualification/);
  data.education.at(-1).organization = '';
  assert.throws(() => validate(data), /education.js.*organization/);
});

test('copy-and-fill templates work in every collection', () => {
  for (const key of ['education', 'achievements', 'projects', 'publications', 'researchProjects', 'researchInterests', 'skills', 'competitions', 'socialLinks', 'experience', 'training']) {
    const source = readFileSync(new URL(`../src/content/${key}.js`, import.meta.url), 'utf8');
    const comment = source.slice(source.indexOf('/* COPY THIS ENTRY'));
    const template = JSON.parse(comment.slice(comment.indexOf('{'), comment.lastIndexOf('}') + 1));
    const data = structuredClone(seed);
    data[key].push(template);
    assert.doesNotThrow(() => render(data), key);
    if (key !== 'socialLinks') {
      assert.doesNotMatch(render(data), new RegExp(template.id));
      template.visible = true;
      assert.doesNotThrow(() => render(data), `${key} visible template`);
    }
  }
});

test('graduate mode updates public biography, education and search metadata', () => {
  const data = structuredClone(seed);
  data.profile.careerStage = 'graduate';
  assert.throws(() => resolveProfile(data.profile), /graduationDate/);
  data.profile.graduationDate = 'December 2027';
  const html = render(data);
  assert.match(html, /Computer Science Graduate/);
  assert.match(html, /Seeking research-focused MSc \/ PhD opportunities/);
  assert.match(html, /Completed December 2027/);
  assert.doesNotMatch(html, /Expected graduation: December 2027/);
  assert.doesNotMatch(html, /content="[^"]*CSE undergraduate/);
  assert.match(html, /Undergraduate thesis/); // Research status stays independently editable.
});

test('CV action has a real download only when a PDF is available', () => {
  const available = render(seed, { cvAvailable: true });
  assert.match(available, /href="cv\/JESAN.pdf" download="Jesan-Academic-CV.pdf"/);
  const absent = render(seed, { cvAvailable: false });
  assert.match(absent, /disabled aria-describedby="cv-status"/);
  assert.doesNotMatch(absent, /href="cv\/JESAN.pdf"/);
});

test('multiple papers render before current research and education', () => {
  const data = structuredClone(seed);
  for (let i = 2; i <= 4; i++) data.publications.push({ ...data.publications[0], id: `test-paper-${i}`, title: `Test paper ${i}`, displayOrder: i });
  const html = render(data);
  assert.equal((html.match(/class="pub-item"/g) || []).length, 4);
  assert.ok(html.indexOf('<section id="publications"') < html.indexOf('<section id="current-research"'));
  assert.ok(html.indexOf('<section id="education"') < html.indexOf('<section id="projects"'));
});

test('eight project previews keep descriptions and links inside their own disclosures', () => {
  const data = structuredClone(seed);
  data.projects = Array.from({ length: 8 }, (_, i) => ({
    id: `project-${i}`, title: `Project ${i}`, category: 'Application',
    shortDescription: `Description ${i}`, repositoryUrl: `https://example.com/repo/${i}`,
    featured: i % 2 === 0,
  }));
  const section = render(data).split('<section id="projects"')[1].split('</section>')[0];
  const cards = [...section.matchAll(/<article [^>]*data-featured="(true|false)"[^>]*>([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, 8);
  cards.forEach(([, featured, card], i) => {
    const [preview, body] = card.split('</summary>');
    assert.equal(featured, String(data.projects[i].featured));
    assert.match(preview, /<details class="project-expand">\s*<summary>/);
    assert.ok(preview.includes(data.projects[i].title));
    assert.ok(body.includes(data.projects[i].shortDescription));
    assert.ok(body.includes(data.projects[i].repositoryUrl));
  });
});

test('research details remain separate from publication filters', () => {
  const data = structuredClone(seed);
  const html = render(data);
  const research = html.split('<section id="current-research"')[1].split('</section>')[0];
  assert.doesNotMatch(research, /class="pub-item|research-mark/);
  assert.match(research, /<details><summary>Questions guiding the study<\/summary>/);
  assert.match(research, /href="https:\/\/faculty\.daffodilvarsity\.edu\.bd\/profile\/cse\/rimi\.html"[^>]*>Tanzina Afroz Rimi<\/a>, Daffodil International University<\/p>/);
  for (const item of data.researchProjects.filter(r => r.visible)) {
    assert.ok(research.includes(item.supervisor));
    for (const question of item.questions) assert.ok(research.includes(question));
  }
  assert.match(html, /data-filter="year"/);
});

test('the initial light render shows theme buttons and the original photo-first profile', () => {
  const html = render(seed);
  assert.match(html, /<div class="theme-switch" role="group" aria-label="Color theme">/);
  assert.match(html, /data-mode="light" aria-pressed="true"/);
  assert.match(html, /data-mode="dark" aria-pressed="false"/);
  assert.match(html, /class="hero-content"><div class="hero-photo">[\s\S]*?class="hero-text">[\s\S]*?<h1>/);
});

test('profile dividers preserve the wording and escape each phrase', () => {
  const data = structuredClone(seed);
  data.profile.interests = 'Vision & ML | <Imaging> | NLP';
  const html = render(data);
  const interests = html.match(/<p class="hero-interests">(.*?)<\/p>/)[1];
  assert.equal(interests.split('class="profile-divider"').length - 1, 2);
  assert.equal(interests.replace(/<\/?span[^>]*>/g, ''), 'Vision &amp; ML | &lt;Imaging&gt; | NLP');
});

test('research interests and training display the requested topics, institutes and dates', () => {
  const html = render(seed);
  const interests = html.split('<section id="research"')[1].split('</section>')[0];
  const training = html.split('<section id="training"')[1].split('</section>')[0];
  for (const title of ['Multimodal Learning', 'Deep Learning']) {
    assert.ok(interests.includes(`<summary>${title}</summary>`));
  }
  for (const [dates, course, provider] of [
    ['11 Oct 2026 – 20 Oct 2026', 'Machine Learning from Zero to Hands-On Bootcamp-2026', 'DIU Quantum Computing Research and Development Center'],
    ['1 Aug 2026 – 30 Dec 2026', 'IT Support &amp; Service (Level 3)', 'SWOT System Ltd. (National Skills Development Authority)'],
    ['1 Aug 2023 – 29 Sep 2023', 'Computer Training &amp; Graphic Design', 'Islamic Foundation (Ministry of Religious Affairs)'],
  ]) {
    const entry = training.split('</article>').find(item => item.includes(course));
    assert.ok(entry?.includes(provider) && entry.includes(dates), course);
  }
  const bootcamp = training.split('</article>').find(item => item.includes('Machine Learning from Zero'));
  assert.ok(bootcamp.includes('href="https://165.101.22.50/2/verify/DIU-2026-10D4D328163648A3B16C/"'));
  assert.match(bootcamp, />Certificate<\/a>/);
  assert.doesNotMatch(training, /<p><\/p>|Instructor:|Student Participant|undefined/);
});

test('independent Android work and the Grade Bondhu dashboard link to their own apps', () => {
  const html = render(seed);
  const experience = html.split('<section id="experience"')[1].split('</section>')[0];
  assert.match(experience, /Independent Android Developer/);
  assert.match(experience, /Academicx TSK/);
  assert.match(experience, /Jan 2026 – Present/);
  assert.ok(experience.includes('href="https://play.google.com/store/apps/details?id=com.jesan.tsk"'));
  assert.doesNotMatch(experience, /XX Position|20XX|Grade Bondhu/);
  const projects = html.split('<section id="projects"')[1].split('</section>')[0];
  const dashboard = projects.split('</article>').find(item => item.includes('Grade Bondhu'));
  assert.match(dashboard, /Web Application/);
  assert.ok(dashboard.includes('href="https://grade-bondhu.vercel.app/dashboard"'));
});

test('experience visibility is configurable; training stays separate', () => {
  const data = structuredClone(seed);
  data.experience.forEach(item => { item.visible = false; });
  const initial = render(data);
  assert.doesNotMatch(initial, /id="experience"|href="#experience"/);
  assert.match(initial, /<h3>Advanced ML &amp; DL Bootcamp<\/h3>/);
  assert.match(initial, /NLP &amp; ML Lab, Daffodil International University/);
  assert.doesNotMatch(initial, /Instructor: SM Shaqib|DIU NLP &amp; ML Lab/);
  assert.doesNotMatch(initial, /Trainer, Advanced|Trained more than 30|Research Assistant/);
  data.experience.push({ id: 'test-ra', title: 'Research Assistant', organization: 'Test Lab', dates: 'Example dates', description: 'Example duties', highlights: ['Example contribution'], visible: true });
  const populated = render(data);
  assert.match(populated, /href="#experience"/);
  assert.ok(populated.indexOf('<section id="current-research"') < populated.indexOf('<section id="experience"'));
  assert.ok(populated.indexOf('<section id="experience"') < populated.indexOf('<section id="education"'));
  assert.match(populated, /Example contribution/);
  data.experience.forEach(item => { item.visible = false; });
  data.training.forEach(item => { item.visible = false; });
  assert.doesNotMatch(render(data), /id="experience"|href="#experience"|id="training"|href="#training"/);
});
