(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  document.documentElement.classList.add("js-ready");
  const canAnimateCursor = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (canAnimateCursor) {
    const cursorEffects = document.createElement("div");
    cursorEffects.className = "cursor-effects";
    cursorEffects.setAttribute("aria-hidden", "true");
    document.body.append(cursorEffects);
    const addClickEffect = (x, y) => {
      const effect = document.createElement("span");
      effect.className = "cursor-effect cursor-effect-click";
      effect.style.left = `${x}px`;
      effect.style.top = `${y}px`;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
      use.setAttribute("href", "#i-flower");
      svg.append(use);
      effect.append(svg);
      effect.addEventListener("animationend", () => effect.remove(), { once: true });
      cursorEffects.append(effect);
    };
    document.addEventListener("pointerdown", event => {
      if (event.pointerType === "mouse" && event.button === 0) {
        addClickEffect(event.clientX, event.clientY);
      }
    }, { passive: true });
    $$(".moment[data-lightbox]").forEach(card => {
      card.addEventListener("pointermove", event => {
        const bounds = card.getBoundingClientRect();
        const horizontal = (event.clientX - bounds.left) / bounds.width * 2 - 1;
        const vertical = (event.clientY - bounds.top) / bounds.height * 2 - 1;
        card.style.setProperty("--tilt-x", `${(horizontal * 3).toFixed(2)}deg`);
        card.style.setProperty("--tilt-y", `${(-vertical * 3).toFixed(2)}deg`);
        card.style.setProperty("--image-x", `${(-horizontal * 4).toFixed(1)}px`);
        card.style.setProperty("--image-y", `${(-vertical * 4).toFixed(1)}px`);
        card.classList.add("is-tilting");
      }, { passive: true });
      card.addEventListener("pointerleave", () => {
        card.classList.remove("is-tilting");
        card.style.removeProperty("--tilt-x");
        card.style.removeProperty("--tilt-y");
        card.style.removeProperty("--image-x");
        card.style.removeProperty("--image-y");
      });
    });
  }
  const hero = $(".hero");
  const curtain = $(".hero-curtain", hero);
  const openButton = $(".hero-curtain-mark", curtain);
  const heroContent = $(".hero-content", hero);
  const heroBottom = $(".hero-bottom", hero);
  const flowerRain = $(".flower-rain", hero);
  const musicPlayer = $("#music-player");
  const musicFrame = $("#invitation-music");
  const musicMute = $("#music-mute");
  let musicMuted = false;
  let musicIsPlaying = false;
  const setMusicControl = (label, muted) => {
    if (!musicMute) return;
    musicMute.setAttribute("aria-label", label);
    musicMute.title = label;
    musicMute.setAttribute("aria-pressed", String(muted));
    $("use", musicMute).setAttribute("href", muted ? "#i-volume-off" : "#i-volume");
  };
  const sendMusicCommand = (func, args = []) => {
    musicFrame?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      "https://www.youtube-nocookie.com"
    );
  };
  if (musicMute && musicFrame) {
    musicMute.addEventListener("click", () => {
      if (!musicIsPlaying) {
        sendMusicCommand("unMute");
        sendMusicCommand("playVideo");
        musicMuted = false;
        musicIsPlaying = true;
        setMusicControl("Mute music", false);
        return;
      }
      musicMuted = !musicMuted;
      sendMusicCommand(musicMuted ? "mute" : "unMute");
      if (!musicMuted) sendMusicCommand("playVideo");
      setMusicControl(musicMuted ? "Unmute music" : "Mute music", musicMuted);
    });
    window.addEventListener("message", event => {
      if (event.source !== musicFrame.contentWindow || event.origin !== "https://www.youtube-nocookie.com") return;
      let payload;
      try {
        payload = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (payload?.event !== "onStateChange") return;
      musicIsPlaying = payload.info === 1;
      if (!musicIsPlaying) {
        setMusicControl("Play music", musicMuted);
      } else {
        setMusicControl(musicMuted ? "Unmute music" : "Mute music", musicMuted);
      }
    });
  }
  if (hero && curtain && openButton) {
    [heroContent, heroBottom].filter(Boolean).forEach(element => {
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
    });
    const openInvitation = () => {
      if (hero.classList.contains("is-loaded")) return;
      hero.classList.add("is-loaded");
      openButton.blur();
      openButton.disabled = true;
      curtain.setAttribute("aria-hidden", "true");
      [heroContent, heroBottom].filter(Boolean).forEach(element => {
        element.inert = false;
        element.removeAttribute("aria-hidden");
      });
      if (musicPlayer && musicFrame && !musicFrame.src) {
        const origin = window.location.origin === "null" ? "" : `&origin=${encodeURIComponent(window.location.origin)}`;
        musicMuted = false;
        musicIsPlaying = true;
        setMusicControl("Mute music", false);
        musicFrame.addEventListener("load", () => {
          if (musicMute) {
            musicMute.disabled = false;
          }
          sendMusicCommand("addEventListener", ["onStateChange"]);
        }, { once: true });
        musicFrame.src = `https://www.youtube-nocookie.com/embed/tdGLInZJF9I?autoplay=1&controls=0&enablejsapi=1&playsinline=1&rel=0${origin}`;
        musicPlayer.hidden = false;
      }
      if (flowerRain && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const colors = ["#f6dfb4", "#e8c77e", "#f0c2b9", "#fff4dc"];
        const flowers = Array.from({ length: 48 }, (_, index) => {
          const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          svg.setAttribute("viewBox", "0 0 24 24");
          svg.setAttribute("aria-hidden", "true");
          const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
          use.setAttribute("href", "#i-flower");
          svg.append(use);
          svg.style.setProperty("--flower-x", `${Math.random() * 100}vw`);
          svg.style.setProperty("--flower-size", `${18 + Math.random() * 20}px`);
          svg.style.setProperty("--flower-color", colors[index % colors.length]);
          svg.style.setProperty("--flower-duration", `${5.2 + Math.random() * 0.6}s`);
          svg.style.setProperty("--flower-delay", `${Math.random() * 4.2}s`);
          svg.style.setProperty("--flower-drift", `${Math.round(Math.random() * 180 - 90)}px`);
          svg.style.setProperty("--flower-turn", `${Math.round(Math.random() * 300 - 150)}deg`);
          return svg;
        });
        flowerRain.replaceChildren(...flowers);
        flowerRain.hidden = false;
        window.setTimeout(() => {
          flowerRain.hidden = true;
          flowerRain.replaceChildren();
        }, 10000);
      }
    };
    openButton.addEventListener("click", openInvitation);
    curtain.addEventListener("click", event => {
      if (event.target !== openButton) openInvitation();
    });
  }
  const config = window.WEDDING_CONFIG;
  const utils = window.WeddingUtils;
  const copy = utils.invitationText(config);
  $$('[data-wedding-text]').forEach(element => {
    const value = copy[element.dataset.weddingText];
    if (value !== undefined) element.textContent = value;
  });
  $$('[data-day]').forEach(card => {
    const event = config.events.find(item => item.day === card.dataset.day);
    if (!event) return;
    const fields = utils.eventText(event, config);
    $$('[data-event-field]', card).forEach(element => {
      if (fields[element.dataset.eventField] !== undefined) element.textContent = fields[element.dataset.eventField];
    });
  });
  $$('[data-ceremony-label]').forEach(element => {
    const event = config.events.find(item => item.day === element.dataset.ceremonyLabel || item.id === element.dataset.ceremonyLabel);
    if (event) element.textContent = `${utils.formatDate(event.date, config, { day: 'numeric', month: 'short' })} · ${event.shortName}`;
  });
  $$('[data-filter]').forEach(button => {
    const event = config.events.find(item => item.day === button.dataset.filter);
    if (!event) return;
    const name = event.filterName || event.shortName;
    const desktop = $('.filter-desktop', button);
    const mobile = $('.filter-mobile', button);
    if (desktop) desktop.textContent = `${utils.formatDate(event.date, config, { day: 'numeric', month: 'short' })} · ${name}`;
    if (mobile) mobile.textContent = name;
  });
  document.title = `${config.couple} — A beautiful beginning`;
  const description = `With full hearts, ${config.couple} invite you to celebrate their wedding. ${copy.celebrationDates} · ${copy.celebrationLocations}.`;
  $$('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]').forEach(meta => { meta.content = description; });
  $$('meta[property="og:title"], meta[name="twitter:title"]').forEach(meta => { meta.content = document.title; });
  $('.countdown')?.setAttribute('aria-label', `Time until the wedding on ${copy.weddingDateLong} at ${copy.weddingTimeZone}`);
  function safeWebUrl(value) {
    try { const url = new URL(value); return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''; }
    catch { return ''; }
  }
  $$('[data-contact]').forEach(link => {
    const phone = String(config.contactPhone || '').replace(/[^+\d]/g, '');
    link.hidden = !phone;
    const actions = link.closest('.guest-actions');
    if (actions) actions.hidden = !phone;
    if (!phone) return;
    link.href = `tel:${phone}`;
  });
  $$('[data-venue-map]').forEach(link => {
    const url = config.venue.name && config.venue.address ? safeWebUrl(config.venue.mapUrl) : '';
    link.hidden = !url;
    if (url) { link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
  });
  const socialLinks = {
    instagram: config.instagram,
    youtube: config.youtube
  };
  $$("[data-social-link]").forEach(link => {
    const url = safeWebUrl(socialLinks[link.dataset.socialLink]);
    link.hidden = !url;
    if (!url) { link.removeAttribute("href"); return; }
    link.hidden = false;
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.classList.remove("social-coming-soon");
    link.removeAttribute("aria-disabled");
    const status = $(".social-status", link);
    if (status) status.textContent = "VISIT";
  });
  if ($('.social-section')) $('.social-section').hidden = !$$('[data-social-link]').some(link => !link.hidden);
  let toastTimer;
  function toast(message) {
    const element = $("#toast");
    element.textContent = message;
    element.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { element.hidden = true; }, 5000);
  }

  // Keep the invitation readable if animation support is unavailable.
  if ("IntersectionObserver" in window) {
    document.documentElement.classList.add("js-ready");
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: .08 });
    $$(".reveal").forEach(element => revealObserver.observe(element));
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          $$(".desktop-nav a").forEach(link => {
            const current = link.hash === `#${entry.target.id}`;
            link.classList.toggle("active", current);
            if (current) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
        }
      });
    }, { rootMargin: "-20% 0px -55% 0px", threshold: 0 });
    $$("main section[id]").forEach(section => sectionObserver.observe(section));
  }

  const menuToggle = $(".menu-toggle");
  const mobileNav = $("#mobile-nav");
  function closeMenu() {
    mobileNav.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
  }
  menuToggle.addEventListener("click", () => {
    const opening = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(opening));
    menuToggle.setAttribute("aria-label", opening ? "Close navigation" : "Open navigation");
    mobileNav.hidden = !opening;
  });
  $$("a", mobileNav).forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("click", event => {
    if (!$("#site-header").contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !mobileNav.hidden) { closeMenu(); menuToggle.focus(); }
  });
  window.matchMedia("(min-width: 701px)").addEventListener("change", event => {
    if (event.matches) closeMenu();
  });

  function updateCountdown() {
    const difference = Math.max(0, new Date(config.weddingDate).getTime() - Date.now());
    const units = {
      days: Math.floor(difference / 86400000),
      hours: Math.floor(difference / 3600000) % 24,
      minutes: Math.floor(difference / 60000) % 60,
      seconds: Math.floor(difference / 1000) % 60
    };
    Object.entries(units).forEach(([unit, value]) => { $(`#count-${unit}`).textContent = String(value).padStart(2, "0"); });
    if (difference === 0) {
      $(".countdown-caption .small-label").textContent = "OUR FOREVER HAS BEGUN";
      $(".countdown-caption p").textContent = "The beginning of all our tomorrows.";
    }
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  function downloadFile(content, filename, mime) {
    const url = URL.createObjectURL(new Blob([content], { type: mime }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $$("[data-calendar]").forEach(button => button.addEventListener("click", () => {
    const kind = button.dataset.calendar === 'celebrations' ? 'celebrations' : 'ceremony';
    const filename = `${config.partner1}-and-${config.partner2}-${kind}.ics`;
    downloadFile(utils.makeCalendar(config, kind), filename, "text/calendar;charset=utf-8");
    toast(kind === 'ceremony' ? `Calendar file downloaded: ${copy.weddingDateLong}, ${copy.weddingTimeZone}.` : 'The celebration dates are ready to add to your calendar.');
  }));

  $$("[data-filter]").forEach(button => button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    $$("[data-filter]").forEach(item => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    $(".event-grid").classList.toggle("is-filtered", filter !== "all");
    $$("[data-day]").forEach(card => {
      card.hidden = filter !== "all" && card.dataset.day !== filter;
      if (!card.hidden) card.classList.add("is-visible");
    });
  }));

  const gallery = $(".photo-gallery");
  if (gallery) {
    const galleryContent = $(".gallery-content", gallery);
    const track = $(".photo-track", gallery);
    const slides = $$(".photo-slide", track);
    const previousButton = $(".gallery-previous", gallery);
    const nextButton = $(".gallery-next", gallery);
    const autoplayButton = $(".gallery-autoplay", gallery);
    const pagination = $(".gallery-pagination", gallery);
    const status = $(".gallery-status", gallery);
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let activeIndex = 0;
    let visibleCount = 0;
    let userPaused = motionPreference.matches;
    let pointerPaused = false;
    let focusPaused = false;
    let autoplayTimer;

    const clearAutoplay = () => {
      window.clearTimeout(autoplayTimer);
      autoplayTimer = undefined;
    };
    const updateAutoplayControl = () => {
      const playing = !userPaused;
      autoplayButton.textContent = playing ? "Pause slideshow" : "Play slideshow";
      autoplayButton.setAttribute("aria-label", playing ? "Pause slideshow" : "Play slideshow");
      autoplayButton.setAttribute("aria-pressed", String(playing));
    };
    const renderGallery = () => {
      if (slides.length === 0) {
        userPaused = true;
        updateAutoplayControl();
        activeIndex = 0;
        visibleCount = 0;
        track.style.transform = "";
        pagination.replaceChildren();
        status.textContent = "No photos yet";
        previousButton.disabled = true;
        nextButton.disabled = true;
        autoplayButton.disabled = true;
        return;
      }

      previousButton.disabled = false;
      nextButton.disabled = false;
      autoplayButton.disabled = false;
      const nextVisibleCount = window.matchMedia("(max-width: 600px)").matches
        ? 1
        : window.matchMedia("(max-width: 900px)").matches ? 2 : 3;
      visibleCount = Math.min(nextVisibleCount, slides.length);
      activeIndex = Math.min(activeIndex, slides.length - visibleCount);
      const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
      const slideWidth = slides[0].getBoundingClientRect().width;
      track.style.transform = `translateX(-${activeIndex * (slideWidth + gap)}px)`;

      slides.forEach((slide, slideIndex) => {
        const hidden = slideIndex < activeIndex || slideIndex >= activeIndex + visibleCount;
        slide.setAttribute("aria-hidden", String(hidden));
        slide.inert = hidden;
      });

      const pageCount = slides.length - visibleCount + 1;
      if (pagination.children.length !== pageCount) {
        const dots = Array.from({ length: pageCount }, (_, pageIndex) => {
          const dot = document.createElement("button");
          dot.type = "button";
          dot.className = "gallery-dot";
          dot.addEventListener("click", () => {
            activeIndex = pageIndex;
            renderGallery();
            scheduleAutoplay();
          });
          return dot;
        });
        pagination.replaceChildren(...dots);
      }
      $$(".gallery-dot", pagination).forEach((dot, pageIndex) => {
        dot.setAttribute("aria-label", `Show photos ${pageIndex + 1} to ${Math.min(pageIndex + visibleCount, slides.length)}`);
        dot.setAttribute("aria-current", String(pageIndex === activeIndex));
      });
      status.textContent = `Photos ${activeIndex + 1}-${Math.min(activeIndex + visibleCount, slides.length)} of ${slides.length}`;
    };
    const canAutoplay = () => gallery.open
      && !userPaused
      && !pointerPaused
      && !focusPaused
      && document.visibilityState === "visible"
      && slides.length > visibleCount;
    const scheduleAutoplay = () => {
      clearAutoplay();
      if (!canAutoplay()) return;
      autoplayTimer = window.setTimeout(() => {
        activeIndex = activeIndex >= slides.length - visibleCount ? 0 : activeIndex + 1;
        renderGallery();
        scheduleAutoplay();
      }, 4500);
    };
    updateAutoplayControl();
    renderGallery();
    gallery.addEventListener("toggle", () => {
      renderGallery();
      scheduleAutoplay();
    });
    galleryContent.addEventListener("pointerenter", () => {
      pointerPaused = true;
      clearAutoplay();
    });
    galleryContent.addEventListener("pointerleave", () => {
      pointerPaused = false;
      scheduleAutoplay();
    });
    galleryContent.addEventListener("focusin", () => {
      focusPaused = true;
      clearAutoplay();
    });
    galleryContent.addEventListener("focusout", event => {
      if (galleryContent.contains(event.relatedTarget)) return;
      focusPaused = false;
      scheduleAutoplay();
    });
    previousButton.addEventListener("click", () => {
      activeIndex = activeIndex === 0 ? slides.length - visibleCount : activeIndex - 1;
      renderGallery();
      scheduleAutoplay();
    });
    nextButton.addEventListener("click", () => {
      activeIndex = activeIndex >= slides.length - visibleCount ? 0 : activeIndex + 1;
      renderGallery();
      scheduleAutoplay();
    });
    autoplayButton.addEventListener("click", () => {
      userPaused = !userPaused;
      updateAutoplayControl();
      scheduleAutoplay();
    });
    window.addEventListener("resize", () => {
      renderGallery();
      scheduleAutoplay();
    });
    document.addEventListener("visibilitychange", scheduleAutoplay);
    motionPreference.addEventListener("change", event => {
      if (event.matches) userPaused = true;
      updateAutoplayControl();
      scheduleAutoplay();
    });
  }

  const lightbox = $("#lightbox");
  let lightboxTrigger;
  $$("[data-lightbox]").forEach(button => button.addEventListener("click", () => {
    lightboxTrigger = button;
    $("#lightbox-image").src = button.dataset.lightbox;
    $("#lightbox-image").alt = $("img", button).alt;
    $("#lightbox-caption").textContent = button.dataset.caption;
    lightbox.showModal();
    document.body.classList.add("modal-open");
  }));
  $(".lightbox-close").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", event => {
    if (event.target !== lightbox) return;
    const box = lightbox.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) lightbox.close();
  });
  lightbox.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
    if (lightboxTrigger) lightboxTrigger.focus();
  });

})();
