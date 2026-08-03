(function () {
  'use strict';

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function qs(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function qsa(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function setAttr(el, attr, value) {
    if (el) el.setAttribute(attr, value);
  }

  function lockScroll() {
    document.body.classList.add('lock-scroll');
  }

  function unlockScroll() {
    document.body.classList.remove('lock-scroll');
  }

  var header = qs('#site-header');

  function initPreloader() {
    var preloader = qs('#preloader');
    if (!preloader) return;
    if (reduceMotion) {
      preloader.classList.add('done');
      return;
    }
    var hide = function () {
      preloader.classList.add('done');
    };
    window.addEventListener('load', function () {
      setTimeout(hide, 350);
    });
    setTimeout(hide, 3500);
  }

  function initHeader() {
    if (!header) return;
    var onScroll = function () {
      if (window.scrollY > 30) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function initMobileMenu() {
    var toggle = qs('#nav-toggle');
    var links = qsa('.mobile-menu__link');
    if (!header || !toggle) return;

    var open = function () {
      header.classList.add('menu-open');
      toggle.classList.add('is-open');
      setAttr(toggle, 'aria-expanded', 'true');
      setAttr(toggle, 'aria-label', 'Close menu');
      lockScroll();
    };

    var close = function () {
      header.classList.remove('menu-open');
      toggle.classList.remove('is-open');
      setAttr(toggle, 'aria-expanded', 'false');
      setAttr(toggle, 'aria-label', 'Open menu');
      unlockScroll();
    };

    toggle.addEventListener('click', function () {
      if (header.classList.contains('menu-open')) {
        close();
      } else {
        open();
      }
    });

    links.forEach(function (link) {
      link.addEventListener('click', close);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('menu-open')) {
        close();
        toggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) close();
    });
  }

  function initScrollspy() {
    var navLinks = qsa('.nav-link, .mobile-menu__link');
    var sections = ['home', 'about', 'menu', 'gallery', 'reservations', 'contact']
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);

    var setActive = function (id) {
      navLinks.forEach(function (link) {
        if (link.getAttribute('href') === '#' + id) {
          link.classList.add('is-active');
        } else {
          link.classList.remove('is-active');
        }
      });
    };

    if (!('IntersectionObserver' in window) || !sections.length) return;

    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-40% 0px -55% 0px' }
    );

    sections.forEach(function (section) {
      spy.observe(section);
    });
  }

  function initReveal() {
    var items = qsa('.reveal');
    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );

    items.forEach(function (el) { io.observe(el); });
  }

  function initMenuTabs() {
    var tabs = qsa('.menu-tab');
    var panels = qsa('.menu-panel');
    if (!tabs.length) return;

    var activate = function (tab) {
      tabs.forEach(function (t) {
        t.classList.remove('is-active');
        setAttr(t, 'aria-selected', 'false');
        setAttr(t, 'tabindex', '-1');
      });
      tab.classList.add('is-active');
      setAttr(tab, 'aria-selected', 'true');
      setAttr(tab, 'tabindex', '0');

      panels.forEach(function (panel) {
        var target = tab.getAttribute('aria-controls');
        if (panel.id === target) {
          panel.classList.add('is-active');
        } else {
          panel.classList.remove('is-active');
        }
      });
    };

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activate(tab);
      });

      tab.addEventListener('keydown', function (e) {
        var next;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          next = tabs[(index + 1) % tabs.length];
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          next = tabs[(index - 1 + tabs.length) % tabs.length];
        }
        if (next) {
          activate(next);
          next.focus();
        }
      });
    });

    activate(tabs[0]);
  }

  function initSlider() {
    var viewport = qs('#testi-viewport');
    var track = qs('#testi-track');
    var prev = qs('#testi-prev');
    var next = qs('#testi-next');
    var dotsWrap = qs('#testi-dots');
    if (!viewport || !track || !prev || !next) return;

    var slides = Array.prototype.slice.call(track.children);
    var count = slides.length;
    var index = 0;
    var timer = null;
    var delay = 6500;

    var buildDots = function () {
      slides.forEach(function (_, i) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'testi__dot';
        dot.setAttribute('aria-label', 'Go to testimonial ' + (i + 1));
        dot.addEventListener('click', function () {
          go(i);
          restart();
        });
        dotsWrap.appendChild(dot);
      });
    };

    var updateDots = function () {
      var dots = qsa('.testi__dot', dotsWrap);
      dots.forEach(function (dot, i) {
        dot.classList.toggle('is-active', i === index);
      });
    };

    var go = function (i) {
      index = (i + count) % count;
      track.style.transform = 'translateX(-' + index * 100 + '%)';
      updateDots();
    };

    var restart = function () {
      if (reduceMotion || count < 2) return;
      clearInterval(timer);
      timer = setInterval(function () {
        go(index + 1);
      }, delay);
    };

    buildDots();
    go(0);

    prev.addEventListener('click', function () {
      go(index - 1);
      restart();
    });
    next.addEventListener('click', function () {
      go(index + 1);
      restart();
    });

    viewport.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        go(index - 1);
        restart();
      } else if (e.key === 'ArrowRight') {
        go(index + 1);
        restart();
      }
    });

    var pause = function () { clearInterval(timer); };
    var resume = function () {
      if (reduceMotion || count < 2) return;
      clearInterval(timer);
      timer = setInterval(function () { go(index + 1); }, delay);
    };

    viewport.addEventListener('mouseenter', pause);
    viewport.addEventListener('mouseleave', resume);
    viewport.addEventListener('focusin', pause);
    viewport.addEventListener('focusout', resume);

    restart();
  }

  function initLightbox() {
    var grid = qs('#gallery-grid');
    var lb = qs('#lightbox');
    var img = qs('#lightbox-img');
    var caption = qs('#lightbox-caption');
    var closeBtn = qs('#lightbox-close');
    var prevBtn = qs('#lightbox-prev');
    var nextBtn = qs('#lightbox-next');
    if (!grid || !lb || !img) return;

    var items = qsa('.gallery-item', grid);
    var current = 0;
    var lastFocused = null;

    var largeSrc = function (src) {
      return src.replace('w=900', 'w=1600');
    };

    var render = function () {
      var item = items[current];
      img.src = largeSrc(qs('img', item).getAttribute('src'));
      img.alt = qs('img', item).alt;
      caption.textContent = item.getAttribute('data-caption') || '';
    };

    var open = function (i) {
      current = i;
      lastFocused = document.activeElement;
      lb.hidden = false;
      render();
      requestAnimationFrame(function () {
        lb.classList.add('is-open');
      });
      lockScroll();
      closeBtn.focus();
    };

    var close = function () {
      lb.classList.remove('is-open');
      unlockScroll();
      setTimeout(function () {
        lb.hidden = true;
      }, 400);
      if (lastFocused) lastFocused.focus();
    };

    var step = function (dir) {
      current = (current + dir + items.length) % items.length;
      render();
    };

    items.forEach(function (item, i) {
      item.addEventListener('click', function () {
        open(i);
      });
    });

    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', function () { step(-1); });
    nextBtn.addEventListener('click', function () { step(1); });

    lb.addEventListener('click', function (e) {
      if (e.target === lb) close();
    });

    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') {
        close();
      } else if (e.key === 'ArrowLeft') {
        step(-1);
      } else if (e.key === 'ArrowRight') {
        step(1);
      }
    });
  }

  function initReservationForm() {
    var form = qs('#reservation-form');
    if (!form) return;

    var grid = qs('.form-grid', form);
    var submit = qs('button[type="submit"]', form);
    var success = qs('#res-success');

    var resetLink = null;

    var fields = {
      name: { validate: function (v) { return v.trim().length >= 2; }, message: 'Please enter your full name.' },
      email: {
        validate: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); },
        message: 'Please enter a valid email address.'
      },
      phone: {
        validate: function (v) { return /^[+()\-.\s\d]{7,}$/.test(v.trim()); },
        message: 'Please enter a valid phone number.'
      },
      date: {
        validate: function (v) {
          if (!v) return false;
          var today = new Date();
          today.setHours(0, 0, 0, 0);
          return new Date(v + 'T00:00:00') >= today;
        },
        message: 'Please choose a date in the future.'
      },
      time: { validate: function (v) { return v.length > 0; }, message: 'Please select a time.' },
      guests: { validate: function (v) { return v.length > 0; }, message: 'Please select the number of guests.' }
    };

    var setError = function (field, message) {
      var error = qs('.form-error', field.parentElement);
      if (message) {
        field.classList.add('invalid');
        setAttr(field, 'aria-invalid', 'true');
        if (error) {
          error.textContent = message;
          error.hidden = false;
        }
      } else {
        field.classList.remove('invalid');
        setAttr(field, 'aria-invalid', 'false');
        if (error) {
          error.hidden = true;
        }
      }
    };

    Object.keys(fields).forEach(function (key) {
      var field = form.elements[key];
      if (!field) return;
      field.addEventListener('input', function () {
        if (field.classList.contains('invalid')) {
          setError(field, fields[key].validate(field.value) ? '' : fields[key].message);
        }
      });
      field.addEventListener('blur', function () {
        if (field.value && !fields[key].validate(field.value)) {
          setError(field, fields[key].message);
        } else if (field.value) {
          setError(field, '');
        }
      });
    });

    var showSuccess = function () {
      grid.hidden = true;
      submit.hidden = true;
      success.hidden = false;
      if (!resetLink) {
        resetLink = document.createElement('button');
        resetLink.type = 'button';
        resetLink.className = 'btn btn--outline btn--sm';
        resetLink.style.marginTop = '1.2rem';
        resetLink.textContent = 'Make another reservation';
        success.appendChild(resetLink);
        resetLink.addEventListener('click', function () {
          form.reset();
          grid.hidden = false;
          submit.hidden = false;
          success.hidden = true;
          qs('#res-name').focus();
        });
      }
      if (typeof success.scrollIntoView === 'function') {
        success.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
      }
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;
      var valid = true;

      Object.keys(fields).forEach(function (key) {
        var field = form.elements[key];
        if (!field) return;
        var ok = fields[key].validate(field.value);
        if (!ok) {
          valid = false;
          setError(field, fields[key].message);
          if (!firstInvalid) firstInvalid = field;
        } else {
          setError(field, '');
        }
      });

      if (valid) {
        showSuccess();
      } else if (firstInvalid) {
        firstInvalid.focus();
      }
    });
  }

  function initNewsletter() {
    var form = qs('#newsletter-form');
    if (!form) return;
    var input = qs('#newsletter-email');
    var msg = qs('#newsletter-msg');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        input.focus();
        input.style.borderColor = '#d98363';
        return;
      }
      input.style.borderColor = '';
      input.value = '';
      msg.hidden = false;
      setTimeout(function () {
        msg.hidden = true;
      }, 6000);
    });

    input.addEventListener('input', function () {
      input.style.borderColor = '';
    });
  }

  function initYear() {
    var year = qs('#year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  initPreloader();
  initHeader();
  initMobileMenu();
  initScrollspy();
  initReveal();
  initMenuTabs();
  initSlider();
  initLightbox();
  initReservationForm();
  initNewsletter();
  initYear();
})();
