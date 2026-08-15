/* ===========================================================
   Dentilys — Script principal
   =========================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initBurgerMenu();
  initHeaderScroll();
  initScrollAnimations();
  initActiveNavLink();
  initContactForm();
  document.getElementById('year').textContent = new Date().getFullYear();
});

/**
 * Ouvre/ferme le menu de navigation mobile et bascule l'icône burger/croix.
 */
function initBurgerMenu() {
  const burgerBtn = document.getElementById('burger-btn');
  const menuMobile = document.getElementById('menu-mobile');
  const iconOpen = document.getElementById('burger-icon-open');
  const iconClose = document.getElementById('burger-icon-close');
  const mobileLinks = document.querySelectorAll('.menu-mobile-link');

  const closeMenu = () => {
    menuMobile.classList.add('hidden');
    iconOpen.classList.remove('hidden');
    iconClose.classList.add('hidden');
  };

  burgerBtn.addEventListener('click', () => {
    const isHidden = menuMobile.classList.contains('hidden');
    menuMobile.classList.toggle('hidden');
    iconOpen.classList.toggle('hidden', isHidden);
    iconClose.classList.toggle('hidden', !isHidden);
  });

  // Ferme le menu mobile automatiquement après le clic sur un lien d'ancre
  mobileLinks.forEach(link => link.addEventListener('click', closeMenu));
}

/**
 * Ajoute une ombre au header dès que la page est scrollée.
 */
function initHeaderScroll() {
  const header = document.getElementById('site-header');
  const onScroll = () => {
    header.classList.toggle('header-scrolled', window.scrollY > 10);
  };
  window.addEventListener('scroll', onScroll);
  onScroll();
}

/**
 * Fait apparaître en fondu les blocs marqués [data-animate] lorsqu'ils entrent dans le viewport.
 */
function initScrollAnimations() {
  const animatedEls = document.querySelectorAll('[data-animate]');
  if (!('IntersectionObserver' in window) || animatedEls.length === 0) {
    animatedEls.forEach(el => el.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  animatedEls.forEach(el => observer.observe(el));
}

/**
 * Met en surbrillance le lien de navigation correspondant à la section visible à l'écran.
 *
 * Calcule la section active à partir de la position de scroll réelle (plutôt que de
 * dépendre uniquement d'IntersectionObserver), pour rester fiable même sur les sections
 * courtes ou en fin de page. En complément, deux cas particuliers sont gérés :
 *  - Clic sur un lien du menu : le bon onglet est activé immédiatement, et la détection
 *    au scroll est verrouillée le temps du défilement fluide (~800ms) pour ne pas être
 *    écrasée par un calcul intermédiaire pendant l'animation.
 *  - Chargement direct sur une ancre (ex. index.html#avis) : le navigateur ne scrolle
 *    vers la section qu'après le rendu initial, donc on active d'abord le lien ciblé
 *    par le hash, puis on verrouille le temps que la page/le scroll natif se stabilisent
 *    avant de laisser le calcul au scroll reprendre la main.
 */
function initActiveNavLink() {
  const sections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.nav-link');
  const header = document.getElementById('site-header');

  if (sections.length === 0) return;

  let isLocked = false;
  let lockTimeout = null;

  // Active un lien précis (par id de section) et désactive tous les autres.
  const activateLink = (id) => {
    navLinks.forEach(link => {
      link.classList.toggle('active-link', link.getAttribute('href') === `#${id}`);
    });
  };

  // Suspend temporairement le recalcul au scroll (le temps d'un défilement fluide).
  const lockDuringScroll = (duration = 800) => {
    isLocked = true;
    clearTimeout(lockTimeout);
    lockTimeout = setTimeout(() => { isLocked = false; }, duration);
  };

  // Détermine l'id de la section actuellement affichée en fonction du scroll.
  // Se base sur l'intervalle réel [offsetTop, offsetTop + hauteur[ de chaque section
  // (et non plus seulement sur "la dernière section dépassée"), pour rester précis
  // même quand une section est nettement plus courte que les autres (ex. "Avis").
  const computeActiveId = () => {
    const headerOffset = (header ? header.offsetHeight : 80) + 40;
    const scrollPos = window.scrollY + headerOffset;
    const reachedBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;

    if (reachedBottom) {
      // Tout en bas de page : force la dernière section (ex. Contact) en actif.
      return sections[sections.length - 1].getAttribute('id');
    }

    for (const section of sections) {
      const top = section.offsetTop;
      const bottom = top + section.offsetHeight;
      if (scrollPos >= top && scrollPos < bottom) {
        return section.getAttribute('id');
      }
    }

    // Filet de sécurité pour les espaces entre deux sections (arrondis, marges) :
    // reste sur la dernière section déjà dépassée plutôt que de retomber en arrière.
    let fallbackId = sections[0].getAttribute('id');
    sections.forEach(section => {
      if (scrollPos >= section.offsetTop) fallbackId = section.getAttribute('id');
    });
    return fallbackId;
  };

  const setActiveLink = () => {
    if (isLocked) return;
    activateLink(computeActiveId());
  };

  // Clic sur un lien du menu desktop : activation immédiate + verrouillage temporaire.
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      const targetId = link.getAttribute('href').replace('#', '');
      if (!document.getElementById(targetId)) return;
      activateLink(targetId);
      lockDuringScroll();
    });
  });

  window.addEventListener('scroll', setActiveLink, { passive: true });
  window.addEventListener('resize', setActiveLink);

  // Cas d'un chargement direct sur une ancre (ex. index.html#avis).
  const initialHash = window.location.hash.replace('#', '');
  if (initialHash && document.getElementById(initialHash)) {
    activateLink(initialHash);
    lockDuringScroll();
    window.addEventListener('load', () => {
      lockDuringScroll();
      setTimeout(setActiveLink, 850);
    });
  } else {
    setActiveLink();
  }
}

/**
 * Valide les champs du formulaire de contact et simule un envoi réussi.
 */
function initContactForm() {
  const form = document.getElementById('contact-form');
  const successMessage = document.getElementById('form-success');
  if (!form) return;

  const fields = {
    nom: { el: document.getElementById('nom'), validate: v => v.trim().length >= 2 },
    telephone: { el: document.getElementById('telephone'), validate: v => /^[0-9+\s]{9,15}$/.test(v.trim()) },
    email: { el: document.getElementById('email'), validate: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) },
    message: { el: document.getElementById('message'), validate: v => v.trim().length >= 5 },
  };

  // Retire l'état d'erreur dès que l'utilisateur corrige un champ
  Object.values(fields).forEach(({ el }) => {
    el.addEventListener('input', () => {
      el.classList.remove('input-error');
      const errorEl = el.parentElement.querySelector('.error-message');
      if (errorEl) errorEl.classList.add('hidden');
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let isValid = true;

    Object.values(fields).forEach(({ el, validate }) => {
      const errorEl = el.parentElement.querySelector('.error-message');
      const fieldIsValid = validate(el.value);
      el.classList.toggle('input-error', !fieldIsValid);
      if (errorEl) errorEl.classList.toggle('hidden', fieldIsValid);
      if (!fieldIsValid) isValid = false;
    });

    if (!isValid) {
      successMessage.classList.remove('visible-flex');
      successMessage.classList.add('hidden');
      return;
    }

    // Pas d'envoi serveur réel : confirmation simulée côté client
    successMessage.classList.remove('hidden');
    successMessage.classList.add('visible-flex');
    form.reset();

    setTimeout(() => {
      successMessage.classList.add('hidden');
      successMessage.classList.remove('visible-flex');
    }, 6000);
  });
}
