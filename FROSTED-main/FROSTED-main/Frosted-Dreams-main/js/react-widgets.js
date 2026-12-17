/*!
 * Frosted Dreams - React 18 Interactive UI Widgets
 * Uses React.createElement so it runs directly in the browser without a build step.
 */
(function () {
    if (typeof React === 'undefined' || typeof ReactDOM === 'undefined') {
        return;
    }

    const { useState, useEffect, useMemo } = React;
    const h = React.createElement;
    const CART_KEY = 'frostedDreamsCart';
    const CART_EVENT = 'fd-cart-updated';

    function readCart() {
        try {
            const raw = localStorage.getItem(CART_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function writeCart(items) {
        try {
            localStorage.setItem(CART_KEY, JSON.stringify(items));
        } catch {
            // Ignore storage quota errors in restricted browsing modes
        }
        window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: items }));
    }

    function addToCart(newItem) {
        const current = readCart();
        const existingIndex = current.findIndex((item) => item.id === newItem.id);
        if (existingIndex >= 0) {
            current[existingIndex] = {
                ...current[existingIndex],
                qty: current[existingIndex].qty + (newItem.qty || 1),
            };
        } else {
            current.push({ ...newItem, qty: newItem.qty || 1 });
        }
        writeCart(current);
        window.dispatchEvent(
            new CustomEvent('fd-toast', { detail: `Added "${newItem.name}" to your order bag` })
        );
    }

    function formatCurrency(amount) {
        const value = Number(amount);
        return `GH₵ ${(Number.isFinite(value) ? value : 0).toFixed(2)}`;
    }

    window.FrostedDreamsCart = {
        addToCart,
        formatCurrency,
    };

    const PAYMENT_METHODS = [
        'MTN MoMo',
        'Telecel Cash',
        'Visa / Mastercard',
        'Bank Transfer',
        'Cash on Delivery / Pickup',
    ];

    /**
     * Global floating Order Bag button, slide-over drawer, and toast notification.
     */
    function BakeryCartDrawer() {
        const [items, setItems] = useState(readCart);
        const [isOpen, setIsOpen] = useState(false);
        const [toast, setToast] = useState('');
        const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);

        useEffect(() => {
            const onCartUpdated = (e) => {
                setItems(Array.isArray(e.detail) ? e.detail : readCart());
            };
            const onStorage = (e) => {
                if (e.key === CART_KEY) {
                    setItems(readCart());
                }
            };
            let toastTimer = null;
            const onToast = (e) => {
                setToast(e.detail || '');
                if (toastTimer) {
                    clearTimeout(toastTimer);
                }
                toastTimer = setTimeout(() => setToast(''), 2600);
            };

            window.addEventListener(CART_EVENT, onCartUpdated);
            window.addEventListener('storage', onStorage);
            window.addEventListener('fd-toast', onToast);
            return () => {
                window.removeEventListener(CART_EVENT, onCartUpdated);
                window.removeEventListener('storage', onStorage);
                window.removeEventListener('fd-toast', onToast);
                if (toastTimer) {
                    clearTimeout(toastTimer);
                }
            };
        }, []);

        useEffect(() => {
            if (!isOpen) {
                return undefined;
            }
            const onKeyDown = (e) => {
                if (e.key === 'Escape') {
                    setIsOpen(false);
                }
            };
            window.addEventListener('keydown', onKeyDown);
            return () => window.removeEventListener('keydown', onKeyDown);
        }, [isOpen]);

        const totalCount = useMemo(
            () => items.reduce((sum, item) => sum + item.qty, 0),
            [items]
        );

        const subtotal = useMemo(
            () => items.reduce((sum, item) => sum + item.price * item.qty, 0),
            [items]
        );

        const updateQty = (id, delta) => {
            const next = items
                .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
                .filter((item) => item.qty > 0);
            writeCart(next);
        };

        const updatePrice = (id, rawValue) => {
            const parsed = parseFloat(rawValue);
            const nextPrice = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
            const next = items.map((item) =>
                item.id === id ? { ...item, price: nextPrice } : item
            );
            writeCart(next);
        };

        const clearCart = () => {
            writeCart([]);
        };

        const proceedToInquiry = () => {
            const summary = items
                .map((item) => `${item.qty}x ${item.name} (${formatCurrency(item.price * item.qty)})`)
                .join(', ');
            const fullText = `${summary} — Estimated Total: ${formatCurrency(subtotal)} — Preferred Payment: ${paymentMethod}`;
            window.location.href = `Contact.html?order=${encodeURIComponent(fullText)}`;
        };

        return h(
            React.Fragment,
            null,
            h(
                'button',
                {
                    type: 'button',
                    className: 'fd-cart-fab',
                    onClick: () => setIsOpen(true),
                    'aria-label': `Open order bag with ${totalCount} items`,
                },
                h('span', null, 'Order Bag'),
                h('span', { className: 'fd-cart-badge' }, totalCount)
            ),
            toast && h('div', { className: 'fd-toast', role: 'status', 'aria-live': 'polite' }, toast),
            isOpen &&
                h(
                    React.Fragment,
                    null,
                    h('div', {
                        className: 'fd-drawer-backdrop',
                        onClick: () => setIsOpen(false),
                    }),
                    h(
                        'aside',
                        {
                            className: 'fd-drawer',
                            role: 'dialog',
                            'aria-modal': 'true',
                            'aria-label': 'Your Frosted Dreams Order Bag',
                        },
                        h(
                            'div',
                            { className: 'fd-drawer-header' },
                            h('h5', { className: 'm-0' }, `Your Order Bag (${totalCount})`),
                            h(
                                'button',
                                {
                                    type: 'button',
                                    className: 'btn btn-sm btn-outline-light',
                                    onClick: () => setIsOpen(false),
                                    'aria-label': 'Close order bag',
                                },
                                'Close'
                            )
                        ),
                        h(
                            'div',
                            { className: 'fd-drawer-body' },
                            items.length === 0
                                ? h(
                                      'div',
                                      { className: 'text-center text-muted py-5' },
                                      h('p', { className: 'mb-3' }, 'Your order bag is empty.'),
                                      h(
                                          'a',
                                          { className: 'btn btn-primary btn-sm', href: 'Services.html' },
                                          'Explore Services & Cakes'
                                      )
                                  )
                                : items.map((item) =>
                                      h(
                                          'div',
                                          { key: item.id, className: 'fd-cart-item' },
                                          h(
                                              'div',
                                              { className: 'd-flex justify-content-between align-items-start gap-2' },
                                              h(
                                                  'div',
                                                  null,
                                                  h('strong', null, item.name),
                                                  item.note &&
                                                      h('div', { className: 'small text-muted' }, item.note)
                                              ),
                                              h(
                                                  'span',
                                                  { className: 'fw-semibold' },
                                                  formatCurrency(item.price * item.qty)
                                              )
                                          ),
                                          h(
                                              'div',
                                              { className: 'd-flex flex-wrap align-items-center justify-content-between gap-2 mt-2' },
                                              h(
                                                  'div',
                                                  { className: 'input-group input-group-sm', style: { maxWidth: '140px' } },
                                                  h('span', { className: 'input-group-text' }, 'GH₵'),
                                                  h('input', {
                                                      type: 'number',
                                                      min: '0',
                                                      step: 'any',
                                                      className: 'form-control',
                                                      value: item.price === 0 ? '' : item.price,
                                                      placeholder: '0.00',
                                                      'aria-label': `Amount in GH₵ for ${item.name}`,
                                                      onChange: (e) => updatePrice(item.id, e.target.value),
                                                  })
                                              ),
                                              h(
                                                  'div',
                                                  { className: 'btn-group btn-group-sm', role: 'group', 'aria-label': 'Quantity controls' },
                                                  h(
                                                      'button',
                                                      {
                                                          type: 'button',
                                                          className: 'btn btn-outline-secondary',
                                                          onClick: () => updateQty(item.id, -1),
                                                          'aria-label': `Decrease quantity of ${item.name}`,
                                                      },
                                                      '−'
                                                  ),
                                                  h(
                                                      'span',
                                                      { className: 'btn btn-outline-secondary disabled text-dark' },
                                                      item.qty
                                                  ),
                                                  h(
                                                      'button',
                                                      {
                                                          type: 'button',
                                                          className: 'btn btn-outline-secondary',
                                                          onClick: () => updateQty(item.id, 1),
                                                          'aria-label': `Increase quantity of ${item.name}`,
                                                      },
                                                      '+'
                                                  )
                                              ),
                                              h(
                                                  'button',
                                                  {
                                                      type: 'button',
                                                      className: 'btn btn-link btn-sm text-danger p-0',
                                                      onClick: () => updateQty(item.id, -item.qty),
                                                  },
                                                  'Remove'
                                              )
                                          )
                                      )
                                  )
                        ),
                        items.length > 0 &&
                            h(
                                'div',
                                { className: 'fd-drawer-footer' },
                                h(
                                    'div',
                                    { className: 'mb-3' },
                                    h('div', { className: 'small fw-semibold mb-2' }, 'Preferred Payment Method'),
                                    h(
                                        'div',
                                        { className: 'fd-pill-group' },
                                        PAYMENT_METHODS.map((method) =>
                                            h(
                                                'button',
                                                {
                                                    key: method,
                                                    type: 'button',
                                                    className: `fd-pill-btn btn-sm${paymentMethod === method ? ' is-selected' : ''}`,
                                                    onClick: () => setPaymentMethod(method),
                                                },
                                                method
                                            )
                                        )
                                    )
                                ),
                                h(
                                    'div',
                                    { className: 'd-flex justify-content-between align-items-center mb-3' },
                                    h('span', { className: 'fw-semibold' }, 'Estimated Subtotal'),
                                    h('strong', { className: 'fs-5' }, formatCurrency(subtotal))
                                ),
                                h(
                                    'div',
                                    { className: 'd-grid gap-2' },
                                    h(
                                        'button',
                                        {
                                            type: 'button',
                                            className: 'btn btn-primary',
                                            onClick: proceedToInquiry,
                                        },
                                        'Proceed to Order Inquiry'
                                    ),
                                    h(
                                        'button',
                                        {
                                            type: 'button',
                                            className: 'btn btn-outline-secondary btn-sm',
                                            onClick: clearCart,
                                        },
                                        'Clear Bag'
                                    )
                                )
                            )
                    )
                )
        );
    }

    const FEATURED_TREATS = [
        {
            id: 'cinnamon-rolls-6',
            name: 'Warm Cinnamon Rolls (Box of 6)',
            category: 'Pastries',
            price: 18,
            tag: 'Bestseller',
            image: 'assets/quick-cinnamon-rolls.jpg',
            description: 'Spiraled brioche pastries filled with cinnamon-sugar and vanilla cream cheese glaze.',
            details: 'Baked fresh every morning with soft brioche dough, warm cinnamon-sugar swirl, and a generous layer of whipped vanilla cream cheese glaze. Box of 6.',
        },
        {
            id: 'eclairs-box-4',
            name: 'Éclairs & Profiteroles Assortment',
            category: 'Pastries',
            price: 22,
            tag: 'French Classic',
            image: 'assets/quick-eclairs.jpg',
            description: 'Light choux pastry filled with vanilla bean custard and topped with dark chocolate.',
            details: 'Crisp French choux pastry piped with silky vanilla bean pastry cream, glazed in dark Belgian chocolate and finished with delicate edible blossoms.',
        },
        {
            id: 'ny-cheesecake',
            name: 'Signature Berry Cheesecake (8")',
            category: 'Cakes',
            price: 38,
            tag: 'Customer Favorite',
            image: 'assets/quick-cheesecake.jpg',
            description: 'Velvety baked cheesecake on a buttery biscuit crust with fresh seasonal berry compote.',
            details: 'Rich, velvety baked cream cheese filling on a golden buttery biscuit crust, crowned with fresh strawberries, blueberries, raspberries, and blackberries. 8" round (serves 10–12).',
        },
        {
            id: 'cupcake-dozen',
            name: 'Artisan Cupcakes (Box of 12)',
            category: 'Cupcakes',
            price: 30,
            tag: 'Party Ready',
            image: 'assets/quick-cupcakes.jpg',
            description: 'Assorted vanilla bean, red velvet, and salted caramel cupcakes with whipped buttercream.',
            details: 'A party-ready assortment of 12 handcrafted cupcakes—vanilla bean, red velvet, chocolate fudge, and salted caramel—topped with whipped buttercream and gourmet garnishes.',
        },
    ];

    /**
     * Interactive Featured Treats Quick-Order Menu on index.html.
     */
    function FeaturedTreatsApp() {
        const [activeCategory, setActiveCategory] = useState('All');
        const [selectedTreat, setSelectedTreat] = useState(null);
        const categories = ['All', 'Pastries', 'Cakes', 'Cupcakes'];

        useEffect(() => {
            if (!selectedTreat) {
                return undefined;
            }
            const onKeyDown = (e) => {
                if (e.key === 'Escape') {
                    setSelectedTreat(null);
                }
            };
            window.addEventListener('keydown', onKeyDown);
            return () => window.removeEventListener('keydown', onKeyDown);
        }, [selectedTreat]);

        const filtered = useMemo(() => {
            if (activeCategory === 'All') {
                return FEATURED_TREATS;
            }
            return FEATURED_TREATS.filter((t) => t.category === activeCategory);
        }, [activeCategory]);

        return h(
            'section',
            { className: 'my-5' },
            h(
                'div',
                { className: 'd-flex flex-wrap justify-content-between align-items-center gap-3 mb-4' },
                h(
                    'div',
                    null,
                    h('h2', { className: 'mb-1' }, 'Quick-Order Favorites'),
                    h('p', { className: 'text-muted mb-0' }, 'Hover to preview, click any photo for full details, or add straight to your bag.')
                ),
                h(
                    'div',
                    { className: 'fd-pill-group', role: 'tablist', 'aria-label': 'Filter treats by category' },
                    categories.map((cat) =>
                        h(
                            'button',
                            {
                                key: cat,
                                type: 'button',
                                role: 'tab',
                                'aria-selected': activeCategory === cat,
                                className: `fd-pill-btn${activeCategory === cat ? ' is-selected' : ''}`,
                                onClick: () => setActiveCategory(cat),
                            },
                            cat
                        )
                    )
                )
            ),
            h(
                'div',
                { className: 'row g-4' },
                filtered.map((treat) =>
                    h(
                        'div',
                        { key: treat.id, className: 'col-sm-6 col-lg-3 d-flex flex-column' },
                        h(
                            'figure',
                            {
                                className: 'fd-gallery-card mb-0',
                                role: 'button',
                                tabIndex: 0,
                                'aria-label': `View full details for ${treat.name}`,
                                onClick: () => setSelectedTreat(treat),
                                onKeyDown: (e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        setSelectedTreat(treat);
                                    }
                                },
                            },
                            h(
                                'div',
                                { className: 'ratio ratio-1x1 fd-gallery-frame' },
                                h('img', {
                                    src: treat.image,
                                    alt: treat.name,
                                    loading: 'lazy',
                                }),
                                h(
                                    'figcaption',
                                    { className: 'fd-gallery-caption' },
                                    h('span', { className: 'fd-gallery-name' }, treat.name),
                                    h('span', { className: 'fd-gallery-sub' }, `Click for details • ${formatCurrency(treat.price)}`)
                                )
                            )
                        ),
                        h(
                            'div',
                            { className: 'd-flex align-items-center justify-content-between gap-2 mt-2 pt-1' },
                            h('strong', { className: 'text-nowrap' }, formatCurrency(treat.price)),
                            h(
                                'button',
                                {
                                    type: 'button',
                                    className: 'btn btn-primary btn-sm flex-grow-1',
                                    onClick: () =>
                                        addToCart({
                                            id: treat.id,
                                            name: treat.name,
                                            price: treat.price,
                                            note: treat.category,
                                        }),
                                },
                                '+ Add to Bag'
                            )
                        )
                    )
                )
            ),
            selectedTreat &&
                h(
                    React.Fragment,
                    null,
                    h('div', {
                        className: 'fd-drawer-backdrop',
                        onClick: () => setSelectedTreat(null),
                    }),
                    h(
                        'div',
                        {
                            className: 'fd-detail-modal',
                            role: 'dialog',
                            'aria-modal': 'true',
                            'aria-labelledby': 'fd-treat-modal-title',
                        },
                        h(
                            'div',
                            { className: 'card border-0 overflow-hidden' },
                            h(
                                'div',
                                { className: 'ratio ratio-4x3' },
                                h('img', {
                                    src: selectedTreat.image,
                                    alt: selectedTreat.name,
                                    style: { objectFit: 'cover' },
                                })
                            ),
                            h(
                                'div',
                                { className: 'card-body p-4' },
                                h(
                                    'div',
                                    { className: 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-2' },
                                    h(
                                        'div',
                                        { className: 'd-flex align-items-center gap-2' },
                                        h('span', { className: 'badge bg-light text-dark border' }, selectedTreat.tag),
                                        h('span', { className: 'small text-muted' }, selectedTreat.category)
                                    ),
                                    h('strong', { className: 'fs-5' }, formatCurrency(selectedTreat.price))
                                ),
                                h('h3', { id: 'fd-treat-modal-title', className: 'h4 fw-bold mb-2' }, selectedTreat.name),
                                h('p', { className: 'text-muted mb-4' }, selectedTreat.details || selectedTreat.description),
                                h(
                                    'div',
                                    { className: 'd-flex flex-wrap gap-2' },
                                    h(
                                        'button',
                                        {
                                            type: 'button',
                                            className: 'btn btn-primary flex-grow-1',
                                            onClick: () => {
                                                addToCart({
                                                    id: selectedTreat.id,
                                                    name: selectedTreat.name,
                                                    price: selectedTreat.price,
                                                    note: selectedTreat.category,
                                                });
                                                setSelectedTreat(null);
                                            },
                                        },
                                        '+ Add to Bag'
                                    ),
                                    h(
                                        'button',
                                        {
                                            type: 'button',
                                            className: 'btn btn-outline-secondary',
                                            onClick: () => setSelectedTreat(null),
                                        },
                                        'Close'
                                    )
                                )
                            )
                        )
                    )
                )
        );
    }

    /**
     * Interactive Custom Cake Price Estimator & Builder on Services.html.
     */
    function CustomCakeBuilder() {
        const occasions = ['Birthday', 'Wedding', 'Anniversary', 'Corporate Event'];
        const sizes = [
            { label: '6" (Serves 8–10)', price: 45 },
            { label: '8" (Serves 14–18)', price: 65 },
            { label: '10" (Serves 22–28)', price: 90 },
            { label: '2-Tier (Serves 35+)', price: 145 },
        ];
        const flavors = ['Vanilla Bean', 'Chocolate Ganache', 'Red Velvet', 'Lemon Berry'];
        const dietaryOptions = [
            { label: 'Standard', extra: 0 },
            { label: 'Gluten-Free', extra: 10 },
            { label: 'Vegan', extra: 12 },
        ];

        const [occasion, setOccasion] = useState(occasions[0]);
        const [sizeIndex, setSizeIndex] = useState(1);
        const [flavor, setFlavor] = useState(flavors[0]);
        const [dietaryIndex, setDietaryIndex] = useState(0);
        const [customAmount, setCustomAmount] = useState('');

        const selectedSize = sizes[sizeIndex];
        const selectedDietary = dietaryOptions[dietaryIndex];
        const estimatedPrice = selectedSize.price + selectedDietary.extra;
        const parsedCustom = parseFloat(customAmount);
        const finalPrice = customAmount !== '' && Number.isFinite(parsedCustom) && parsedCustom >= 0
            ? parsedCustom
            : estimatedPrice;

        const buildItem = () => ({
            id: `custom-cake-${occasion}-${sizeIndex}-${flavor}-${dietaryIndex}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            name: `Custom ${occasion} Cake`,
            price: finalPrice,
            note: `${selectedSize.label} • ${flavor} • ${selectedDietary.label}`,
        });

        const handleInquireNow = () => {
            const item = buildItem();
            const summary = `${item.name} (${item.note}) — Estimated Price: ${formatCurrency(item.price)}`;
            window.location.href = `Contact.html?order=${encodeURIComponent(summary)}`;
        };

        return h(
            'section',
            { className: 'fd-widget-panel my-5' },
            h(
                'div',
                { className: 'row g-4 align-items-center' },
                h(
                    'div',
                    { className: 'col-lg-8' },
                    h('h2', { className: 'h3 mb-1' }, 'Custom Cake Estimator'),
                    h('p', { className: 'text-muted mb-4' }, 'Customize your celebration cake and get an instant price estimate.'),
                    h(
                        'div',
                        { className: 'mb-3' },
                        h('label', { className: 'form-label fw-semibold' }, 'Occasion'),
                        h(
                            'div',
                            { className: 'fd-pill-group' },
                            occasions.map((occ) =>
                                h(
                                    'button',
                                    {
                                        key: occ,
                                        type: 'button',
                                        className: `fd-pill-btn${occasion === occ ? ' is-selected' : ''}`,
                                        onClick: () => setOccasion(occ),
                                    },
                                    occ
                                )
                            )
                        )
                    ),
                    h(
                        'div',
                        { className: 'mb-3' },
                        h('label', { className: 'form-label fw-semibold' }, 'Cake Size'),
                        h(
                            'div',
                            { className: 'fd-pill-group' },
                            sizes.map((s, idx) =>
                                h(
                                    'button',
                                    {
                                        key: s.label,
                                        type: 'button',
                                        className: `fd-pill-btn${sizeIndex === idx ? ' is-selected' : ''}`,
                                        onClick: () => setSizeIndex(idx),
                                    },
                                    `${s.label} (${formatCurrency(s.price)})`
                                )
                            )
                        )
                    ),
                    h(
                        'div',
                        { className: 'mb-3' },
                        h('label', { className: 'form-label fw-semibold' }, 'Flavor'),
                        h(
                            'div',
                            { className: 'fd-pill-group' },
                            flavors.map((flav) =>
                                h(
                                    'button',
                                    {
                                        key: flav,
                                        type: 'button',
                                        className: `fd-pill-btn${flavor === flav ? ' is-selected' : ''}`,
                                        onClick: () => setFlavor(flav),
                                    },
                                    flav
                                )
                            )
                        )
                    ),
                    h(
                        'div',
                        null,
                        h('label', { className: 'form-label fw-semibold' }, 'Dietary Preference'),
                        h(
                            'div',
                            { className: 'fd-pill-group' },
                            dietaryOptions.map((opt, idx) =>
                                h(
                                    'button',
                                    {
                                        key: opt.label,
                                        type: 'button',
                                        className: `fd-pill-btn${dietaryIndex === idx ? ' is-selected' : ''}`,
                                        onClick: () => setDietaryIndex(idx),
                                    },
                                    opt.extra > 0 ? `${opt.label} (+${formatCurrency(opt.extra)})` : opt.label
                                )
                            )
                        )
                    )
                ),
                h(
                    'div',
                    { className: 'col-lg-4' },
                    h(
                        'div',
                        { className: 'card border-0 bg-light' },
                        h(
                            'div',
                            { className: 'card-body text-center' },
                            h('span', { className: 'text-uppercase small text-muted fw-semibold' }, 'Estimated Price (GH₵)'),
                            h('div', { className: 'display-5 fw-bold my-2' }, formatCurrency(finalPrice)),
                            h(
                                'div',
                                { className: 'input-group input-group-sm mb-3' },
                                h('span', { className: 'input-group-text' }, 'GH₵'),
                                h('input', {
                                    type: 'number',
                                    min: '0',
                                    step: 'any',
                                    className: 'form-control',
                                    value: customAmount,
                                    placeholder: `Custom amount (default ${estimatedPrice})`,
                                    'aria-label': 'Custom price in GH₵',
                                    onChange: (e) => setCustomAmount(e.target.value),
                                })
                            ),
                            h(
                                'p',
                                { className: 'small text-muted mb-3' },
                                `${occasion} • ${selectedSize.label} • ${flavor} • ${selectedDietary.label}`
                            ),
                            h(
                                'div',
                                { className: 'd-grid gap-2' },
                                h(
                                    'button',
                                    {
                                        type: 'button',
                                        className: 'btn btn-primary',
                                        onClick: () => addToCart(buildItem()),
                                    },
                                    '+ Add Custom Cake to Bag'
                                ),
                                h(
                                    'button',
                                    {
                                        type: 'button',
                                        className: 'btn btn-outline-secondary btn-sm',
                                        onClick: handleInquireNow,
                                    },
                                    'Inquire About This Cake'
                                )
                            )
                        )
                    )
                )
            )
        );
    }

    function mountIfPresent(id, Component) {
        const rootEl = document.getElementById(id);
        if (rootEl) {
            ReactDOM.createRoot(rootEl).render(h(Component));
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        // Ensure global cart mount exists on every page
        let cartRoot = document.getElementById('react-cart-root');
        if (!cartRoot) {
            cartRoot = document.createElement('div');
            cartRoot.id = 'react-cart-root';
            document.body.appendChild(cartRoot);
        }
        ReactDOM.createRoot(cartRoot).render(h(BakeryCartDrawer));

        mountIfPresent('react-featured-treats', FeaturedTreatsApp);
        mountIfPresent('react-cake-builder', CustomCakeBuilder);
    });
})();
