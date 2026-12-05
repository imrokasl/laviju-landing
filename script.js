// =============================================
// LAVIJU LANDING PAGE — JavaScript
// Scroll animations and nav behavior
// =============================================

(function () {
  'use strict';

  // Supabase Dashboard-generated recovery emails use the project's Site URL
  // because they cannot receive the admin app's redirectTo option. Forward
  // those callbacks from the public landing site to the admin reset form while
  // preserving the one-time recovery fragment.
  const authParameters = new URLSearchParams(window.location.hash.slice(1));
  const isRecoveryCallback = authParameters.get('type') === 'recovery';
  const isExpiredRecoveryCallback =
    authParameters.get('error') === 'access_denied' &&
    authParameters.get('error_code') === 'otp_expired';

  if (isRecoveryCallback || isExpiredRecoveryCallback) {
    const isLocalhost =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const adminOrigin = isLocalhost ? 'http://localhost:5173' : 'https://admin.laviju.lt';
    window.location.replace(`${adminOrigin}/reset-password${window.location.hash}`);
    return;
  }

  // --- Navigation scroll effect ---
  const nav = document.getElementById('nav');

  function handleNavScroll() {
    const scrollY = window.scrollY;
    if (scrollY > 40) {
      nav.classList.add('nav--scrolled');
    } else {
      nav.classList.remove('nav--scrolled');
    }
  }

  window.addEventListener('scroll', handleNavScroll, { passive: true });
  handleNavScroll();

  // --- Mobile menu toggle ---
  // The open menu is a modal dialog, so everything a screen reader or the
  // keyboard can reach while it is open lives inside it, its own close button
  // included. That button is drawn exactly where the menu button's X was (the
  // menu button hides meanwhile), focused on open; Tab stays inside, Escape
  // closes, and focus goes back to the menu button.
  const menuBtn = document.getElementById('nav-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const navLogo = document.getElementById('nav-logo');
  const desktopNavLinks = document.getElementById('nav-links');
  const mobileMenuLinks = Array.from(mobileMenu.querySelectorAll('.mobile-menu__link'));
  let menuClose = mobileMenu.querySelector('.mobile-menu__close');
  if (!menuClose) {
    // Pages whose markup predates the button get the same one
    menuClose = document.createElement('button');
    menuClose.type = 'button';
    menuClose.className = 'mobile-menu__close';
    menuClose.setAttribute('aria-label', 'Uždaryti meniu');
    menuClose.innerHTML = '<span></span><span></span>';
    mobileMenu.insertBefore(menuClose, mobileMenu.firstChild);
  }
  const menuFocusables = [menuClose].concat(mobileMenuLinks);
  const pageRegions = Array.from(document.body.children).filter(function (element) {
    return element !== nav && element !== mobileMenu && element.tagName !== 'SCRIPT';
  });
  let menuOpen = false;

  function setMenuOpen(nextOpen) {
    menuOpen = nextOpen;
    if (menuOpen) {
      // Put the dialog's X over the menu button, wherever the nav has it now
      const box = menuBtn.getBoundingClientRect();
      mobileMenu.style.setProperty('--menu-btn-top', box.top + 'px');
      mobileMenu.style.setProperty('--menu-btn-left', box.left + 'px');
    }
    mobileMenu.classList.toggle('mobile-menu--open', menuOpen);
    nav.classList.toggle('nav--menu-open', menuOpen);
    mobileMenu.setAttribute('aria-hidden', String(!menuOpen));
    menuBtn.setAttribute('aria-expanded', String(menuOpen));
    navLogo.inert = menuOpen;
    desktopNavLinks.inert = menuOpen;
    menuBtn.inert = menuOpen;
    pageRegions.forEach(function (element) {
      element.inert = menuOpen;
    });

    if (menuOpen) {
      document.body.style.overflow = 'hidden';
      menuClose.focus();
    } else {
      document.body.style.overflow = '';
    }
  }

  function closeMenuToButton() {
    setMenuOpen(false);
    menuBtn.focus({ preventScroll: true });
  }

  menuBtn.addEventListener('click', function () {
    setMenuOpen(!menuOpen);
  });

  menuClose.addEventListener('click', closeMenuToButton);

  // Close mobile menu on link click
  mobileMenuLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      if (menuOpen) closeMenuToButton();
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && menuOpen) {
      closeMenuToButton();
      return;
    }

    if (event.key === 'Tab' && menuOpen) {
      const firstElement = menuFocusables[0];
      const lastElement = menuFocusables[menuFocusables.length - 1];

      if (!mobileMenu.contains(document.activeElement)) {
        event.preventDefault();
        firstElement.focus();
      } else if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 768 && menuOpen) {
      setMenuOpen(false);
    }
  });

  // --- Smooth scroll for nav links ---
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      const target = href && href.length > 1 ? document.getElementById(href.slice(1)) : null;
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // --- Scroll reveal animations ---
  const revealElements = document.querySelectorAll(
    '.feature-card, .principle-card, .step, .domain-card, .contact__card, .contact__form-wrap, .section__header, .cta__inner'
  );

  revealElements.forEach(function (el) {
    el.classList.add('reveal');
  });

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal--visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    revealElements.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealElements.forEach(function (el) {
      el.classList.add('reveal--visible');
    });
  }

  // --- Active nav link highlight on scroll ---
  var sections = document.querySelectorAll('section[id]');
  var navLinks = document.querySelectorAll('.nav__link');

  function highlightNav() {
    var scrollY = window.scrollY + 100;

    sections.forEach(function (section) {
      var top = section.offsetTop;
      var height = section.offsetHeight;
      var id = section.getAttribute('id');

      if (scrollY >= top && scrollY < top + height) {
        navLinks.forEach(function (link) {
          link.classList.remove('nav__link--active');
          if (link.getAttribute('href') === '#' + id) {
            link.classList.add('nav__link--active');
          }
        });
      }
    });
  }

  window.addEventListener('scroll', highlightNav, { passive: true });
  highlightNav();
})();
