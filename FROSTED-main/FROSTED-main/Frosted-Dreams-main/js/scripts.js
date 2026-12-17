/*!
 * Start Bootstrap - Small Business v5.0.6 (https://startbootstrap.com/template/small-business)
 * Copyright 2013-2023 Start Bootstrap
 * Licensed under MIT (https://github.com/StartBootstrap/startbootstrap-small-business/blob/master/LICENSE)
 */

document.addEventListener('DOMContentLoaded', () => {
    initScrollProgress();
    initNavbarScroll();
    initBackToTop();
    initServicesPage();
    initContactForm();
    initScrollReveal();
    initScrollParallax();
    initHomePhotoParallax();
    initHomePatternParallax();
    initGalleryScrollMotion();
});

/**
 * Adds a floating "Back to top" button that appears after scrolling down.
 */
function initBackToTop() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fd-back-to-top';
    button.setAttribute('aria-label', 'Back to top');
    button.title = 'Back to top';
    button.textContent = '↑';

    button.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.body.appendChild(button);

    const toggleVisibility = () => {
        button.classList.toggle('is-visible', window.scrollY > 280);
    };

    window.addEventListener('scroll', toggleVisibility, { passive: true });
    toggleVisibility();
}

/**
 * Enhances Services.html with a live keyword filter and pre-filled inquiry links.
 */
function initServicesPage() {
    if (!document.getElementById('react-cake-builder')) {
        return;
    }

    const serviceCards = Array.from(document.querySelectorAll('.card .card-img-top'))
        .map((img) => img.closest('.col-md-4'))
        .filter(Boolean);

    if (serviceCards.length === 0) {
        return;
    }

    // Wire up Add to Bag buttons on service cards and menu items
    document.querySelectorAll('.fd-add-bag-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const container = btn.closest('.card-footer, li');
            const input = container ? container.querySelector('.fd-price-input') : null;
            const parsed = input ? parseFloat(input.value) : parseFloat(btn.dataset.itemPrice);
            const price = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
            const id = btn.dataset.itemId || `item-${Date.now()}`;
            const name = btn.dataset.itemName || 'Bakery Item';
            const note = btn.dataset.itemNote || 'Menu';

            if (window.FrostedDreamsCart) {
                window.FrostedDreamsCart.addToCart({ id, name, price, note });
            }
        });
    });

    // Click any Treat Inspiration photo to add it to the Order Bag
    document.querySelectorAll('.fd-gallery-card').forEach((card) => {
        const addTreat = () => {
            const nameEl = card.querySelector('.fd-gallery-name');
            const name = nameEl ? nameEl.textContent.trim() : 'Treat';
            const id = `treat-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
            if (window.FrostedDreamsCart) {
                window.FrostedDreamsCart.addToCart({
                    id,
                    name,
                    price: 0,
                    note: 'Treat Inspiration — set GH₵ amount in bag',
                });
            }
        };

        card.addEventListener('click', addTreat);
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                addTreat();
            }
        });
    });

    // Pass selected service name to Contact.html
    serviceCards.forEach((col) => {
        const titleEl = col.querySelector('.card-title');
        const orderLink = col.querySelector('.card-footer a[href="Contact.html"]');
        if (titleEl && orderLink) {
            const serviceName = titleEl.textContent.trim();
            orderLink.href = `Contact.html?service=${encodeURIComponent(serviceName)}`;
        }
    });

    // Insert a search filter bar above the first row of service cards
    const firstRow = serviceCards[0].closest('.row');
    if (!firstRow || !firstRow.parentElement) {
        return;
    }

    const filterWrapper = document.createElement('div');
    filterWrapper.className = 'fd-filter-bar';

    const inputGroup = document.createElement('div');
    inputGroup.className = 'input-group';

    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'form-control';
    searchInput.placeholder = 'Search services (e.g., cakes, catering, classes)...';
    searchInput.setAttribute('aria-label', 'Filter services');

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'btn btn-outline-secondary';
    clearBtn.textContent = 'Clear';
    clearBtn.hidden = true;

    inputGroup.append(searchInput, clearBtn);
    filterWrapper.appendChild(inputGroup);

    const emptyState = document.createElement('div');
    emptyState.className = 'fd-empty-state';
    emptyState.innerHTML = '<p class="mb-2">No services match your search.</p>';

    const resetLink = document.createElement('button');
    resetLink.type = 'button';
    resetLink.className = 'btn btn-primary btn-sm';
    resetLink.textContent = 'Show all services';
    emptyState.appendChild(resetLink);

    firstRow.parentElement.insertBefore(filterWrapper, firstRow);
    firstRow.parentElement.appendChild(emptyState);

    const applyFilter = () => {
        const query = searchInput.value.trim().toLowerCase();
        let visibleCount = 0;

        serviceCards.forEach((col) => {
            const text = col.textContent.toLowerCase();
            const matches = !query || text.includes(query);
            col.classList.toggle('d-none', !matches);
            if (matches) {
                visibleCount += 1;
            }
        });

        clearBtn.hidden = query.length === 0;
        emptyState.classList.toggle('is-visible', visibleCount === 0);
    };

    const resetFilter = () => {
        searchInput.value = '';
        applyFilter();
        searchInput.focus();
    };

    searchInput.addEventListener('input', applyFilter);
    clearBtn.addEventListener('click', resetFilter);
    resetLink.addEventListener('click', resetFilter);
}

/**
 * Enhances Contact.html with ?service= pre-fill, validation, character count, and feedback.
 */
function initContactForm() {
    const contactForm = document.getElementById('contactForm');
    const feedback = document.getElementById('formFeedback');
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const messageInput = document.getElementById('message');

    if (!contactForm || !feedback || !nameInput || !emailInput || !messageInput) {
        return;
    }

    // Pre-fill message if navigated from a service card or React order bag
    const params = new URLSearchParams(window.location.search);
    const requestedOrder = params.get('order');
    const requestedService = params.get('service');
    if (requestedOrder && !messageInput.value.trim()) {
        messageInput.value = `Hello Frosted Dreams, I would like to place an inquiry for:\n${requestedOrder}`;
        nameInput.focus();
    } else if (requestedService && !messageInput.value.trim()) {
        messageInput.value = `Hello Frosted Dreams, I would like to inquire about "${requestedService}".`;
        nameInput.focus();
    }

    // Add live character counter under the message textarea
    const charHint = document.createElement('div');
    charHint.className = 'form-text text-end';
    messageInput.insertAdjacentElement('afterend', charHint);

    const updateCharHint = () => {
        const len = messageInput.value.trim().length;
        charHint.textContent = `${len} character${len === 1 ? '' : 's'}`;
    };
    messageInput.addEventListener('input', updateCharHint);
    updateCharHint();

    const showAlert = (type, text) => {
        feedback.textContent = '';
        const alertBox = document.createElement('div');
        alertBox.className = `alert alert-${type}`;
        alertBox.setAttribute('role', 'alert');
        alertBox.textContent = text;
        feedback.appendChild(alertBox);
    };

    contactForm.addEventListener('submit', (event) => {
        event.preventDefault();

        const senderName = nameInput.value.trim();
        const senderEmail = emailInput.value.trim();
        const messageText = messageInput.value.trim();

        if (!senderName) {
            showAlert('warning', 'Please enter your name before sending.');
            nameInput.focus();
            return;
        }
        if (!senderEmail || !emailInput.checkValidity()) {
            showAlert('warning', 'Please enter a valid email address.');
            emailInput.focus();
            return;
        }
        if (messageText.length < 10) {
            showAlert('warning', 'Please include a bit more detail in your message (at least 10 characters).');
            messageInput.focus();
            return;
        }

        showAlert(
            'success',
            `Thank you, ${senderName}! Your message has been received. We will reply to ${senderEmail} soon.`
        );
        contactForm.reset();
        updateCharHint();
    });
}

/**
 * Adds a top reading/scroll progress bar that fills as the user scrolls.
 */
function initScrollProgress() {
    const bar = document.createElement('div');
    bar.className = 'fd-scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    let ticking = false;
    const updateProgress = () => {
        const scrollTop = window.scrollY;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const percent = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
        bar.style.width = `${percent}%`;
        ticking = false;
    };

    window.addEventListener(
        'scroll',
        () => {
            if (!ticking) {
                window.requestAnimationFrame(updateProgress);
                ticking = true;
            }
        },
        { passive: true }
    );
    updateProgress();
}

/**
 * Compacts and elevates the sticky navbar once the page is scrolled.
 */
function initNavbarScroll() {
    const navbar = document.querySelector('.fd-navbar');
    if (!navbar) {
        return;
    }

    const updateNavbar = () => {
        navbar.classList.toggle('is-scrolled', window.scrollY > 40);
    };

    window.addEventListener('scroll', updateNavbar, { passive: true });
    updateNavbar();
}

/**
 * Gently fades and slides in cards, panels, and sections with staggered delays on scroll.
 */
function initScrollReveal() {
    const targets = document.querySelectorAll(
        '.card, .fd-trust-strip, .fd-widget-panel, .fd-testimonial-card, .fd-hero-image-wrap, .fd-gallery-card'
    );
    if (targets.length === 0) {
        return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-revealed');
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );

    targets.forEach((el, idx) => {
        el.classList.add('fd-reveal');
        el.style.transitionDelay = `${(idx % 3) * 70}ms`;
        observer.observe(el);
    });
}

/**
 * Applies a subtle vertical parallax effect to hero images while scrolling.
 */
function initScrollParallax() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const heroImg = document.querySelector('.fd-hero-image-wrap img');
    if (prefersReducedMotion || !heroImg) {
        return;
    }

    let ticking = false;
    const updateParallax = () => {
        const rect = heroImg.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
            const offset = Math.max(-24, Math.min(24, window.scrollY * 0.08));
            heroImg.style.transform = `translateY(${offset}px) scale(1.03)`;
        }
        ticking = false;
    };

    window.addEventListener(
        'scroll',
        () => {
            if (!ticking) {
                window.requestAnimationFrame(updateParallax);
                ticking = true;
            }
        },
        { passive: true }
    );
}

/**
 * Applies subtle alternating vertical motion to Treat Inspiration gallery cards while scrolling.
 */
function initGalleryScrollMotion() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frames = Array.from(document.querySelectorAll('.fd-gallery-frame'));
    if (prefersReducedMotion || frames.length === 0) {
        return;
    }

    let ticking = false;
    const updateGalleryMotion = () => {
        const viewportCenter = window.innerHeight * 0.5;
        frames.forEach((frame, idx) => {
            const rect = frame.getBoundingClientRect();
            if (rect.bottom > -40 && rect.top < window.innerHeight + 40) {
                const distanceRatio = (rect.top + rect.height * 0.5 - viewportCenter) / window.innerHeight;
                const direction = idx % 3 === 1 ? -1 : 1;
                const offset = Math.max(-10, Math.min(10, distanceRatio * 14 * direction));
                frame.style.setProperty('--fd-scroll-y', `${offset.toFixed(2)}px`);
            }
        });
        ticking = false;
    };

    window.addEventListener(
        'scroll',
        () => {
            if (!ticking) {
                window.requestAnimationFrame(updateGalleryMotion);
                ticking = true;
            }
        },
        { passive: true }
    );
    updateGalleryMotion();
}

/**
 * Smoothly scrolls the home page pastry photo background independently of other parallax layers.
 */
function initHomePhotoParallax() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const photoLayer = document.querySelector('.fd-home-photo-parallax');
    if (prefersReducedMotion || !photoLayer) {
        return;
    }

    let ticking = false;
    const updatePhotoParallax = () => {
        const offset = -Math.min(110, window.scrollY * 0.08);
        photoLayer.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0) scale(1.06)`;
        ticking = false;
    };

    window.addEventListener(
        'scroll',
        () => {
            if (!ticking) {
                window.requestAnimationFrame(updatePhotoParallax);
                ticking = true;
            }
        },
        { passive: true }
    );
    updatePhotoParallax();
}

/**
 * Smoothly scrolls the seamless bakery pattern background on the home page.
 */
function initHomePatternParallax() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const bgLayer = document.querySelector('.fd-home-parallax-bg');
    if (prefersReducedMotion || !bgLayer) {
        return;
    }

    const tileSize = 420;
    let ticking = false;
    const updatePattern = () => {
        const offset = -((window.scrollY * 0.16) % tileSize);
        bgLayer.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
        ticking = false;
    };

    window.addEventListener(
        'scroll',
        () => {
            if (!ticking) {
                window.requestAnimationFrame(updatePattern);
                ticking = true;
            }
        },
        { passive: true }
    );
    updatePattern();
}
