const app = document.getElementById('app');
const navInner = document.getElementById('jump-nav-inner');
let currentSection = null;
let currentGrid = null;
let currentSubKeywords = '';
const sections = [];

const slugify = text =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

rawData.trim().split('\n').forEach(line => {
  line = line.trim();
  if (!line) return;

  // Extract optional {keywords} from the end of ANY line (category, subcategory, or link)
  let keywords = '';
  const kwMatch = line.match(/\s*\{([^}]+)\}\s*$/);
  if (kwMatch) {
    keywords = kwMatch[1].trim().toLowerCase();
    line = line.slice(0, kwMatch.index).trim();
  }

  const cleanHeader = text => text.replace(/\*\*/g, '').trim();

  if (line.startsWith('# ')) {
    const title = cleanHeader(line.slice(2));
    const id = slugify(title);

    currentSection = document.createElement('section');
    currentSection.className = 'category-section';
    currentSection.id = id;
    currentSection.dataset.keywords = keywords;
    currentSection.innerHTML = `<h2 class="category-title">${title}</h2>`;
    app.appendChild(currentSection);
    sections.push(currentSection);

    const navLink = document.createElement('a');
    navLink.href = `#${id}`;
    navLink.className = 'jump-link';
    navLink.textContent = title;
    navInner.appendChild(navLink);

    currentGrid = null;
    currentSubKeywords = '';
  } else if (line.startsWith('## ') || line.startsWith('### ')) {
    if (!currentSection) return;
    const level = line.startsWith('### ') ? 'sub-h3' : 'sub-h2';
    const heading = document.createElement('h3');
    heading.className = `subcategory-title ${level}`;
    heading.textContent = cleanHeader(line.replace(/^#+\s*/, ''));
    currentSection.appendChild(heading);

    currentGrid = null;
    currentSubKeywords = keywords;
  } else {
    if (!currentSection) return;
    if (!currentGrid) {
      currentGrid = document.createElement('div');
      currentGrid.className = 'card-grid';
      currentGrid.dataset.subKeywords = currentSubKeywords;
      currentSection.appendChild(currentGrid);
    }

    let title = '', url = '', desc = '';
    const mid = line.indexOf('](');

    if (line.startsWith('[') && mid !== -1) {
      title = line.slice(1, mid);
      const rest = line.slice(mid + 2);
      const dashIdx = rest.indexOf(') - ');
      if (dashIdx !== -1) {
        url = rest.slice(0, dashIdx);
        desc = rest.slice(dashIdx + 4).trim();
      } else if (rest.endsWith(')')) {
        url = rest.slice(0, -1);
      }
    }

    if (url) {
      const card = document.createElement('a');
      card.href = url;
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
      card.className = 'link-card';
      card.dataset.keywords = keywords;
      card.innerHTML = `
        <span class="card-title">${title}</span>
        ${desc ? `<span class="card-desc">${desc}</span>` : ''}
      `;
      currentGrid.appendChild(card);
    } else {
      const [plainTitle, plainDesc] = line.split(/\s+-\s+/);
      const card = document.createElement('div');
      card.className = 'link-card disabled';
      card.dataset.keywords = keywords;
      card.innerHTML = `
        <span class="card-title">${plainTitle}</span>
        ${plainDesc ? `<span class="card-desc">${plainDesc}</span>` : ''}
      `;
      currentGrid.appendChild(card);
    }
  }
});

// Highlight active category in jump-menu while scrolling
const navLinks = document.querySelectorAll('.jump-link');
const observer = new IntersectionObserver(
  entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.classList.toggle(
            'active',
            link.getAttribute('href') === `#${entry.target.id}`
          );
        });
      }
    });
  },
  { rootMargin: '-20% 0px -70% 0px' }
);
sections.forEach(sec => observer.observe(sec));

// Live Search Filter (matches title, description, category, subcategory, and custom keywords)
const searchInput = document.getElementById('search-input');
const noResults = document.getElementById('no-results');

searchInput.addEventListener('input', e => {
  const query = e.target.value.toLowerCase().trim();
  let totalVisible = 0;

  document.querySelectorAll('.category-section').forEach(section => {
    const categoryName = section.querySelector('.category-title').textContent.toLowerCase();
    const categoryKw = section.dataset.keywords || '';
    const categoryMatches =
      query && (categoryName.includes(query) || categoryKw.includes(query));

    let visibleInSection = 0;

    section.querySelectorAll('.card-grid').forEach(grid => {
      const prev = grid.previousElementSibling;
      const hasSubHeading = prev && prev.classList.contains('subcategory-title');
      const subName = hasSubHeading ? prev.textContent.toLowerCase() : '';
      const subKw = grid.dataset.subKeywords || '';
      const subMatches =
        query && (subName.includes(query) || subKw.includes(query));

      let hasVisibleCards = false;

      Array.from(grid.children).forEach(card => {
        const text = card.textContent.toLowerCase();
        const cardKw = card.dataset.keywords || '';
        const isMatch =
          !query ||
          categoryMatches ||
          subMatches ||
          text.includes(query) ||
          cardKw.includes(query);

        card.style.display = isMatch ? '' : 'none';
        if (isMatch) {
          hasVisibleCards = true;
          visibleInSection++;
          totalVisible++;
        }
      });

      grid.style.display = hasVisibleCards ? '' : 'none';
      if (hasSubHeading) {
        prev.style.display = hasVisibleCards ? '' : 'none';
      }
    });

     const hasMatches = visibleInSection > 0;
    section.style.display = visibleInSection > 0 ? '' : 'none';
    // Hide or show the corresponding pill in the jump-menu
    const navPill = navInner.querySelector(`.jump-link[href="#${section.id}"]`);
    if (navPill) {
      navPill.style.display = hasMatches ? '' : 'none';
    }
  });
 // Hide the jump-menu row completely when no categories match
  navInner.style.display = totalVisible > 0 ? '' : 'none';
  noResults.hidden = totalVisible > 0;
});

// Back-to-Top Button
const backToTopBtn = document.getElementById('back-to-top');

window.addEventListener('scroll', () => {
  backToTopBtn.classList.toggle('visible', window.scrollY > 400);
});

backToTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Keyboard Shortcut: Press "/" to focus search, "Escape" to clear & unfocus
document.addEventListener('keydown', e => {
  const tag = document.activeElement.tagName;
  const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement.isContentEditable;

  if (e.key === '/' && !isTyping) {
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
  } else if (e.key === 'Escape' && document.activeElement === searchInput) {
    searchInput.value = '';
    searchInput.dispatchEvent(new Event('input'));
    searchInput.blur();
  }
});

// Open Discord links directly in the Discord app, with browser fallback
function toDiscordAppUrl(href) {
  try {
    const url = new URL(href);
    const host = url.hostname.replace(/^www\./, '');

    if (host === 'discord.gg') {
      const code = url.pathname.replace(/^\/+/, '');
      return code ? `discord://-/invite/${code}` : null;
    }

    if (host === 'discord.com' || host.endsWith('.discord.com')) {
      if (
        url.pathname.startsWith('/invite/') ||
        url.pathname.startsWith('/channels/') ||
        url.pathname.startsWith('/users/')
      ) {
        return `discord://-${url.pathname}`;
      }
    }
  } catch (_) {}
  return null;
}

app.addEventListener('click', e => {
  const card = e.target.closest('a.link-card');
  if (!card) return;

  // Keep middle-click, Ctrl+click, Cmd+click, and Shift+click working normally
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

  const appUrl = toDiscordAppUrl(card.href);
  if (!appUrl) return;

  e.preventDefault();
  window.location.href = appUrl;

  // If Discord didn't take focus within 1.2s, open the standard web link instead
  const timer = setTimeout(() => {
    if (!document.hidden) {
      window.open(card.href, '_blank', 'noopener,noreferrer');
    }
  }, 1200);

  const cancelFallback = () => clearTimeout(timer);
  window.addEventListener('blur', cancelFallback, { once: true });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) cancelFallback();
    },
    { once: true }
  );
});