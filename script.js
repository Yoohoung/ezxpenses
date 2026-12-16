// --- DOM SELECTORS ---
const nameInput = document.getElementById('productName');
const priceInput = document.getElementById('productPrice');
const photoInput = document.getElementById('productPhotoInput');
const photoUploadLabelText = document.getElementById('photoUploadLabelText');
const photoPreviewBar = document.getElementById('photoPreviewBar');
const photoPreviewImg = document.getElementById('photoPreviewImg');
const photoPreviewName = document.getElementById('photoPreviewName');
const clearPhotoBtn = document.getElementById('clearPhotoBtn');

const selectAllCheckbox = document.getElementById('selectAllCheckbox');
const tableBody = document.getElementById('productTableBody');
const windowTotalPriceDisplay = document.getElementById('windowTotalPrice');
const totalPriceDisplay = document.getElementById('totalPrice');
const purchaseCurrentBalanceDisplay = document.getElementById('purchaseCurrentBalance');
const summaryAfterMoneyDisplay = document.getElementById('summaryAfterMoney');
const projectedBalanceDisplay = document.getElementById('projectedBalanceDisplay');
const projectedHint = document.getElementById('projectedHint');

const inventoryCountBadge = document.getElementById('inventoryCountBadge');
const dashSelectedTotal = document.getElementById('dashSelectedTotal');
const dashQueueCount = document.getElementById('dashQueueCount');
const dashQueuePreview = document.getElementById('dashQueuePreview');

const goToPurchaseBtn = document.getElementById('goToPurchaseBtn');
const dashOpenPurchasePageBtn = document.getElementById('dashOpenPurchasePageBtn');
const backToDashboardBtn = document.getElementById('backToDashboardBtn');

const historyTotalDisplay = document.getElementById('historyTotal');
const historyTotalMirrorDisplay = document.getElementById('historyTotalMirror');
const addButton = document.getElementById('addBtn');
const clearButton = document.getElementById('clearBtn');
const purchaseButton = document.getElementById('purchaseBtn');
const clearHistoryButton = document.getElementById('clearHistoryBtn');
const expandHistoryButton = document.getElementById('expandHistoryBtn');
const historyList = document.getElementById('historyList');

// Balance & Account Elements
const balanceDisplay = document.getElementById('balanceDisplay');
const balanceCard = document.querySelector('.balance-card');
const deductionFloat = document.getElementById('deductionFloat');
const addMoneyInput = document.getElementById('addMoneyInput');
const addMoneyBtn = document.getElementById('addMoneyBtn');

const dashUsername = document.getElementById('dashUsername');
const dashPaymentMethod = document.getElementById('dashPaymentMethod');
const accountMetaText = document.getElementById('accountMetaText');
const openAccountBtn = document.getElementById('openAccountBtn');

const accountForm = document.getElementById('accountForm');
const accUsername = document.getElementById('accUsername');
const accPaymentMethod = document.getElementById('accPaymentMethod');
const accCurrency = document.getElementById('accCurrency');
const accBalance = document.getElementById('accBalance');

const profileUsername = document.getElementById('profileUsername');
const profilePayment = document.getElementById('profilePayment');
const profileCurrency = document.getElementById('profileCurrency');
const profileTotalSpent = document.getElementById('profileTotalSpent');
const profileMoneyLeft = document.getElementById('profileMoneyLeft');

// Purchased Page Elements
const purchasedItemsGrid = document.getElementById('purchasedItemsGrid');
const pendingCountBadge = document.getElementById('pendingCountBadge');
const filterPills = document.querySelectorAll('.filter-pill');

// Modals & Toast
const confirmPurchaseModal = document.getElementById('confirmPurchaseModal');
const confirmBadge = document.getElementById('confirmBadge');
const confirmTitle = document.getElementById('confirmTitle');
const confirmMessageText = document.getElementById('confirmMessageText');
const confirmBreakdown = document.getElementById('confirmBreakdown');
const cancelPurchaseBtn = document.getElementById('cancelPurchaseBtn');
const proceedPurchaseBtn = document.getElementById('proceedPurchaseBtn');

const alertOverlay = document.getElementById('customAlert');
const alertIconText = document.getElementById('alertIconText');
const alertIconContainer = document.getElementById('alertIconContainer');
const alertMessageText = document.getElementById('alertMessageText');
const closeAlertBtn = document.getElementById('closeAlertBtn');

const receiptModal = document.getElementById('receiptModal');
const receiptModalDate = document.getElementById('receiptModalDate');
const receiptModalItems = document.getElementById('receiptModalItems');
const receiptModalTotal = document.getElementById('receiptModalTotal');
const closeReceiptBtn = document.getElementById('closeReceiptBtn');
const printReceiptBtn = document.getElementById('printReceiptBtn');

const expandedLogModal = document.getElementById('expandedLogModal');
const expandedLogBody = document.getElementById('expandedLogBody');
const closeExpandedLogBtn = document.getElementById('closeExpandedLogBtn');

const toastNotification = document.getElementById('toastNotification');
const toastMessage = document.getElementById('toastMessage');

// --- STATE ---
let pendingPhotoDataUrl = null;
let activeReceiptCache = {};
let purchasedOrders = [];
let currentPurchasedFilter = 'all';
let currentOpenReceiptId = null;
let toastTimeoutToken = null;
let pendingPurchaseBatch = null;
let phpAvailable = false;

let accountState = {
    username: 'Guest',
    paymentMethod: 'GCash',
    currency: '₱',
    balance: 1000.00
};

const animatedTargets = new Map();

// --- NUMBER ANIMATION HELPER ---
function animateMoney(el, targetValue, duration = 450) {
    if (!el) return;
    const prev = animatedTargets.get(el) ?? targetValue;
    animatedTargets.set(el, targetValue);

    if (Math.abs(prev - targetValue) < 0.001) {
        el.innerText = formatMoney(targetValue);
        return;
    }

    const startTime = performance.now();
    function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = prev + (targetValue - prev) * eased;
        el.innerText = formatMoney(current);
        if (progress < 1) {
            requestAnimationFrame(step);
        } else {
            el.innerText = formatMoney(targetValue);
        }
    }
    requestAnimationFrame(step);
}

function formatMoney(amount) {
    const num = Number(amount) || 0;
    const sym = accountState.currency || '₱';
    return `${sym}${num.toFixed(2)}`;
}

// --- SEPARATE PAGE NAVIGATION ---
function switchView(viewName) {
    document.querySelectorAll('.nav-tab').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view-section').forEach(sec => {
        sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    if (viewName === 'purchased') {
        renderPurchasedOrders();
    } else if (viewName === 'account') {
        syncAccountInputs();
    } else if (viewName === 'dashboard') {
        renderDashboardSnapshot();
    }
}

document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
});
goToPurchaseBtn.addEventListener('click', () => switchView('purchase'));
dashOpenPurchasePageBtn.addEventListener('click', () => switchView('purchase'));
backToDashboardBtn.addEventListener('click', () => switchView('dashboard'));
openAccountBtn.addEventListener('click', () => switchView('account'));

// --- TOAST & MODALS ---
function showToast(message) {
    toastMessage.innerText = message;
    clearTimeout(toastTimeoutToken);
    toastNotification.classList.add('show');
    toastTimeoutToken = setTimeout(() => {
        toastNotification.classList.remove('show');
    }, 2600);
}

function openModal(overlayEl) {
    overlayEl.style.display = 'flex';
    requestAnimationFrame(() => overlayEl.classList.add('open'));
}

function closeModal(overlayEl) {
    overlayEl.classList.remove('open');
    setTimeout(() => {
        if (!overlayEl.classList.contains('open')) {
            overlayEl.style.display = 'none';
        }
    }, 260);
}

function showCustomAlert(message, type = 'error') {
    alertIconContainer.classList.remove('success', 'error');
    alertIconText.innerText = type === 'success' ? '✔' : '✕';
    alertIconContainer.classList.add(type === 'success' ? 'success' : 'error');
    alertMessageText.innerText = message;
    openModal(alertOverlay);
    closeAlertBtn.focus();
}

closeAlertBtn.addEventListener('click', () => closeModal(alertOverlay));
closeReceiptBtn.addEventListener('click', () => {
    closeModal(receiptModal);
    currentOpenReceiptId = null;
});
closeExpandedLogBtn.addEventListener('click', () => closeModal(expandedLogModal));
cancelPurchaseBtn.addEventListener('click', () => {
    pendingPurchaseBatch = null;
    closeModal(confirmPurchaseModal);
});

window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (confirmPurchaseModal.classList.contains('open')) {
            pendingPurchaseBatch = null;
            closeModal(confirmPurchaseModal);
        }
        if (alertOverlay.classList.contains('open')) closeModal(alertOverlay);
        if (receiptModal.classList.contains('open')) closeModal(receiptModal);
        if (expandedLogModal.classList.contains('open')) closeModal(expandedLogModal);
    }
});

// --- PHOTO UPLOAD HANDLING ---
photoInput.addEventListener('change', function() {
    const file = this.files && this.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(evt) {
        pendingPhotoDataUrl = evt.target.result;
        photoPreviewImg.src = pendingPhotoDataUrl;
        photoPreviewName.innerText = file.name;
        photoPreviewBar.style.display = 'flex';
        photoUploadLabelText.innerText = '📷 Change';
    };
    reader.readAsDataURL(file);
});

clearPhotoBtn.addEventListener('click', function() {
    pendingPhotoDataUrl = null;
    photoInput.value = "";
    photoPreviewBar.style.display = 'none';
    photoUploadLabelText.innerText = '📷 Photo';
});

// --- ACCOUNT & BALANCE SYNC ---
function syncAccountInputs() {
    accUsername.value = accountState.username;
    accPaymentMethod.value = accountState.paymentMethod;
    accCurrency.value = accountState.currency;
    accBalance.value = Number(accountState.balance).toFixed(2);
}

function updateAccountUI() {
    const totalSpent = getTotalSpent();

    dashUsername.innerText = accountState.username || 'Guest';
    dashPaymentMethod.innerText = `${accountState.paymentMethod} · ${accountState.currency}`;
    accountMetaText.innerHTML = `Signed in as <strong>${escapeHtml(accountState.username)}</strong> · PHP Sync: <span id="syncStatusBadge" class="sync-badge">${phpAvailable ? 'Connected' : 'Local Fallback'}</span>`;

    animateMoney(balanceDisplay, accountState.balance);
    animateMoney(purchaseCurrentBalanceDisplay, accountState.balance);
    animateMoney(historyTotalDisplay, totalSpent);
    animateMoney(historyTotalMirrorDisplay, totalSpent);

    profileUsername.innerText = accountState.username || 'Guest';
    profilePayment.innerText = accountState.paymentMethod || 'GCash';
    profileCurrency.innerText = accountState.currency;
    profileTotalSpent.innerText = formatMoney(totalSpent);
    profileMoneyLeft.innerText = formatMoney(accountState.balance);

    calculateTotal();
}

accountForm.addEventListener('submit', function(e) {
    e.preventDefault();
    accountState.username = accUsername.value.trim() || 'Guest';
    accountState.paymentMethod = accPaymentMethod.value;
    accountState.currency = accCurrency.value;
    const parsedBal = parseFloat(accBalance.value);
    if (!isNaN(parsedBal) && parsedBal >= 0) {
        accountState.balance = parsedBal;
    }
    updateAccountUI();
    persistAll();
    showToast(`Logged in as ${accountState.username}`);
    switchView('dashboard');
});

addMoneyBtn.addEventListener('click', function() {
    const amount = parseFloat(addMoneyInput.value);
    if (isNaN(amount) || amount <= 0) {
        showCustomAlert("Enter a valid positive amount to add to your balance.", "error");
        return;
    }
    accountState.balance += amount;
    addMoneyInput.value = "";
    updateAccountUI();
    persistAll();
    showToast(`Added ${formatMoney(amount)} to balance`);
});

// --- CALCULATIONS, SELECT ALL & DASHBOARD SNAPSHOT ---
function syncSelectAllState() {
    const checkboxes = tableBody.querySelectorAll('.product-checkbox');
    if (checkboxes.length === 0) {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = false;
        return;
    }
    const checkedCount = Array.from(checkboxes).filter(cb => cb.checked).length;
    selectAllCheckbox.checked = checkedCount === checkboxes.length;
    selectAllCheckbox.indeterminate = checkedCount > 0 && checkedCount < checkboxes.length;
}

selectAllCheckbox.addEventListener('change', function() {
    const shouldCheck = this.checked;
    tableBody.querySelectorAll('.product-checkbox').forEach(cb => {
        cb.checked = shouldCheck;
    });
    calculateTotal();
    saveLocalStorageData();
});

function renderDashboardSnapshot() {
    const rows = Array.from(tableBody.querySelectorAll('tr'));
    inventoryCountBadge.innerText = rows.length;
    dashQueueCount.innerText = rows.length;

    let selectedTotal = 0;
    const selectedItems = [];

    rows.forEach(row => {
        const cb = row.querySelector('.product-checkbox');
        const name = row.querySelector('.row-product-name').innerText;
        const qty = parseInt(row.querySelector('.qty-input').value, 10) || 1;
        const rowTotal = parseFloat(cb.getAttribute('data-total-price')) || 0;
        if (cb && cb.checked) {
            selectedTotal += rowTotal;
            selectedItems.push({ name, qty, rowTotal });
        }
    });

    animateMoney(dashSelectedTotal, selectedTotal, 250);

    if (selectedItems.length === 0) {
        dashQueuePreview.innerHTML = `<p class="muted-sub">No selected items queued on the Purchase Page.</p>`;
    } else {
        dashQueuePreview.innerHTML = selectedItems.map(item => `
            <div class="queue-preview-item">
                <span>${escapeHtml(item.name)} × ${item.qty}</span>
                <strong class="money-value">${formatMoney(item.rowTotal)}</strong>
            </div>
        `).join('');
    }
}

function calculateTotal() {
    let selectedTotal = 0;
    let windowTotal = 0;

    tableBody.querySelectorAll('tr').forEach(row => {
        const checkbox = row.querySelector('.product-checkbox');
        if (checkbox) {
            const rowTotal = parseFloat(checkbox.getAttribute('data-total-price')) || 0;
            windowTotal += rowTotal;
            if (checkbox.checked) {
                selectedTotal += rowTotal;
            }
        }
    });

    animateMoney(windowTotalPriceDisplay, windowTotal, 250);
    animateMoney(totalPriceDisplay, selectedTotal, 250);

    const remainingAfter = accountState.balance - selectedTotal;
    animateMoney(summaryAfterMoneyDisplay, remainingAfter, 250);
    animateMoney(projectedBalanceDisplay, remainingAfter, 250);

    if (selectedTotal === 0) {
        projectedHint.innerText = "Select items on Purchase Page";
        projectedBalanceDisplay.style.color = "var(--money-green)";
        summaryAfterMoneyDisplay.style.color = "var(--money-green)";
    } else if (remainingAfter < 0) {
        projectedHint.innerText = "Insufficient balance for selected items";
        projectedBalanceDisplay.style.color = "var(--danger)";
        summaryAfterMoneyDisplay.style.color = "var(--danger)";
    } else {
        projectedHint.innerText = `After selecting ${formatMoney(selectedTotal)}`;
        projectedBalanceDisplay.style.color = "var(--money-green)";
        summaryAfterMoneyDisplay.style.color = "var(--money-green)";
    }

    syncSelectAllState();
    renderDashboardSnapshot();
}

function getTotalSpent() {
    return Object.values(activeReceiptCache).reduce((sum, r) => sum + (Number(r.totalAmount) || 0), 0);
}

// --- PRODUCT ROWS (DIFFERENT PRICE DOES NOT MERGE) ---
function appendProductRow(name, basePrice, qty, isChecked, photo = null) {
    const numericBase = parseFloat(basePrice) || 0;
    const numericQty = parseInt(qty, 10) || 1;
    const totalPrice = numericBase * numericQty;

    const newRow = document.createElement('tr');
    const thumbHtml = photo
        ? `<img src="${photo}" alt="${escapeHtml(name)}" class="product-thumb">`
        : `<span class="no-thumb">None</span>`;

    newRow.innerHTML = `
        <td><input type="checkbox" class="product-checkbox" data-base-price="${numericBase}" data-total-price="${totalPrice}" ${isChecked ? 'checked' : ''}></td>
        <td>${thumbHtml}</td>
        <td>
            <span class="row-product-name">${escapeHtml(name)}</span>
            <span class="price-tag-pill">@ ${formatMoney(numericBase)}</span>
        </td>
        <td><input type="number" class="qty-input" value="${numericQty}" min="1"></td>
        <td class="price-cell money-value">${formatMoney(totalPrice)}</td>
        <td><button type="button" class="delete-btn" title="Remove Item">&times;</button></td>
    `;

    newRow._photoData = photo || null;
    tableBody.appendChild(newRow);

    const checkbox = newRow.querySelector('.product-checkbox');
    const qtyInput = newRow.querySelector('.qty-input');
    const priceCell = newRow.querySelector('.price-cell');

    qtyInput.addEventListener('input', function() {
        let currentQty = parseInt(qtyInput.value, 10);
        if (isNaN(currentQty) || currentQty < 1) currentQty = 1;
        const newTotal = numericBase * currentQty;
        priceCell.innerText = formatMoney(newTotal);
        checkbox.setAttribute('data-total-price', newTotal);
        calculateTotal();
        saveLocalStorageData();
    });

    checkbox.addEventListener('change', function() {
        calculateTotal();
        saveLocalStorageData();
    });

    newRow.querySelector('.delete-btn').addEventListener('click', function() {
        newRow.remove();
        calculateTotal();
        saveLocalStorageData();
    });

    syncSelectAllState();
}

addButton.addEventListener('click', function() {
    const name = nameInput.value.trim();
    const price = parseFloat(priceInput.value);

    if (name === "" || isNaN(price) || price < 0) {
        showCustomAlert("Please enter a valid product name and non-negative price.", "error");
        return;
    }

    let matchedRow = null;
    for (const row of tableBody.querySelectorAll('tr')) {
        const existingName = row.querySelector('.row-product-name').innerText.trim().toLowerCase();
        const cb = row.querySelector('.product-checkbox');
        const existingBasePrice = parseFloat(cb.getAttribute('data-base-price'));

        if (existingName === name.toLowerCase() && Math.abs(existingBasePrice - price) < 0.001) {
            matchedRow = row;
            break;
        }
    }

    if (matchedRow) {
        const cb = matchedRow.querySelector('.product-checkbox');
        const qtyInput = matchedRow.querySelector('.qty-input');
        const priceCell = matchedRow.querySelector('.price-cell');
        const nextQty = (parseInt(qtyInput.value, 10) || 1) + 1;
        const nextTotal = price * nextQty;

        qtyInput.value = nextQty;
        priceCell.innerText = formatMoney(nextTotal);
        cb.setAttribute('data-total-price', nextTotal);
        cb.checked = true;
        if (pendingPhotoDataUrl) {
            matchedRow._photoData = pendingPhotoDataUrl;
            matchedRow.cells[1].innerHTML = `<img src="${pendingPhotoDataUrl}" alt="${escapeHtml(name)}" class="product-thumb">`;
        }
    } else {
        appendProductRow(name, price, 1, true, pendingPhotoDataUrl);
    }

    calculateTotal();
    saveLocalStorageData();

    nameInput.value = "";
    priceInput.value = "";
    clearPhotoBtn.click();
    nameInput.focus();
});

// --- PURCHASE INTENSITY CONFIRMATION TIERS ---
function getIntensityConfig(amount) {
    if (amount >= 1000) {
        return {
            badge: "HIGH SPEND · ₱1,000+",
            title: "Are you 100% sure about this major purchase?",
            message: `This purchase is ₱1,000 or more (${formatMoney(amount)}). Double-check your balance before confirming.`
        };
    }
    if (amount >= 750) {
        return {
            badge: "ELEVATED SPEND · ₱750+",
            title: "Are you sure? This is a fairly big expense.",
            message: `This totals ₱750 or more (${formatMoney(amount)}). Still want to mark these items as purchased?`
        };
    }
    if (amount >= 500) {
        return {
            badge: "MODERATE-HIGH · ₱500+",
            title: "Are you sure? This product total is getting pricey.",
            message: `This purchase is ₱500 or more (${formatMoney(amount)}). Confirm to deduct from your balance.`
        };
    }
    if (amount >= 200) {
        return {
            badge: "NOTICE · ₱200+",
            title: "Are you sure? This product is a little expensive.",
            message: `This purchase is ₱200 or more (${formatMoney(amount)}). Proceed with marking as purchased?`
        };
    }
    return {
        badge: "STANDARD CONFIRMATION",
        title: "Are you sure?",
        message: `Mark selected item(s) worth ${formatMoney(amount)} as purchased?`
    };
}

purchaseButton.addEventListener('click', function() {
    const checkedProducts = [];
    let aggregateSum = 0;

    tableBody.querySelectorAll('tr').forEach(row => {
        const checkbox = row.querySelector('.product-checkbox');
        if (checkbox && checkbox.checked) {
            const name = row.querySelector('.row-product-name').innerText;
            const qty = parseInt(row.querySelector('.qty-input').value, 10) || 1;
            const basePrice = parseFloat(checkbox.getAttribute('data-base-price')) || 0;
            const totalPrice = parseFloat(checkbox.getAttribute('data-total-price')) || 0;

            checkedProducts.push({
                row,
                name,
                qty,
                basePrice,
                totalPrice,
                photo: row._photoData || null
            });
            aggregateSum += totalPrice;
        }
    });

    if (checkedProducts.length === 0) {
        showCustomAlert("Please check at least one product box to mark as purchased!", "error");
        return;
    }

    if (aggregateSum > accountState.balance) {
        showCustomAlert(`Insufficient balance! You have ${formatMoney(accountState.balance)} left, but selected ${formatMoney(aggregateSum)}.`, "error");
        return;
    }

    const highestUnitOrTotal = Math.max(
        aggregateSum,
        ...checkedProducts.map(p => p.totalPrice)
    );
    const cfg = getIntensityConfig(highestUnitOrTotal);

    const itemLinesHtml = checkedProducts.map(p => `
        <div style="display:flex;justify-content:space-between;gap:8px;font-size:0.82rem;">
            <span>${p.qty > 1 ? `${p.qty}x ` : ''}${escapeHtml(p.name)} <small>(@ <span class="confirm-money">${formatMoney(p.basePrice)}</span>)</small></span>
            <strong class="confirm-money">${formatMoney(p.totalPrice)}</strong>
        </div>
    `).join('');

    pendingPurchaseBatch = { checkedProducts, aggregateSum };
    confirmBadge.innerText = cfg.badge;
    confirmTitle.innerText = cfg.title;
    confirmMessageText.innerText = cfg.message;
    confirmBreakdown.innerHTML = `
        <div><strong>Items Selected:</strong> ${checkedProducts.length}</div>
        <div style="display:flex;flex-direction:column;gap:4px;padding:6px 0;border-top:1px dashed var(--border);border-bottom:1px dashed var(--border);">${itemLinesHtml}</div>
        <div><strong>Purchase Total:</strong> <span class="confirm-money"><strong>${formatMoney(aggregateSum)}</strong></span></div>
        <div><strong>Balance After Deduction:</strong> <span class="confirm-money"><strong>${formatMoney(accountState.balance - aggregateSum)}</strong></span></div>
    `;
    openModal(confirmPurchaseModal);
});

proceedPurchaseBtn.addEventListener('click', function() {
    if (!pendingPurchaseBatch) return;
    const { checkedProducts, aggregateSum } = pendingPurchaseBatch;
    pendingPurchaseBatch = null;
    closeModal(confirmPurchaseModal);

    const dateLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const receiptId = "rcpt_" + Date.now();

    const cleanItems = checkedProducts.map(p => {
        p.row.remove();

        purchasedOrders.unshift({
            id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            receiptId,
            name: p.name,
            qty: p.qty,
            basePrice: p.basePrice,
            totalPrice: p.totalPrice,
            date: dateLabel,
            photo: p.photo,
            received: false
        });

        return {
            name: p.name,
            qty: p.qty,
            basePrice: p.basePrice,
            totalPrice: p.totalPrice,
            photo: p.photo
        };
    });

    activeReceiptCache[receiptId] = {
        id: receiptId,
        date: dateLabel,
        items: cleanItems,
        totalAmount: aggregateSum
    };

    accountState.balance = Math.max(0, accountState.balance - aggregateSum);
    triggerBalanceDeductionAnimation(aggregateSum);

    appendHistoryItemRow(receiptId);
    renderPurchasedOrders();
    updateAccountUI();
    persistAll();

    showToast(`Purchased ${formatMoney(aggregateSum)} · Balance updated`);
});

function triggerBalanceDeductionAnimation(amount) {
    deductionFloat.innerText = `-${formatMoney(amount)}`;
    deductionFloat.classList.remove('animate-deduct');
    balanceCard.classList.remove('deduct-pulse');
    void deductionFloat.offsetWidth;
    void balanceCard.offsetWidth;
    deductionFloat.classList.add('animate-deduct');
    balanceCard.classList.add('deduct-pulse');
}

// --- PURCHASED & ORDERS PAGE ---
filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
        filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        currentPurchasedFilter = pill.dataset.filter;
        renderPurchasedOrders();
    });
});

function renderPurchasedOrders() {
    const pendingCount = purchasedOrders.filter(o => !o.received).length;
    pendingCountBadge.innerText = pendingCount;

    const filtered = purchasedOrders.filter(o => {
        if (currentPurchasedFilter === 'pending') return !o.received;
        if (currentPurchasedFilter === 'received') return o.received;
        return true;
    });

    if (filtered.length === 0) {
        purchasedItemsGrid.innerHTML = `<p class="muted-sub">No purchased items in this view yet.</p>`;
        return;
    }

    purchasedItemsGrid.innerHTML = "";
    filtered.forEach(order => {
        const card = document.createElement('div');
        card.className = 'purchased-card';
        const imgHtml = order.photo
            ? `<img src="${order.photo}" alt="${escapeHtml(order.name)}" class="purchased-card-img">`
            : `<div class="no-thumb" style="width:56px;height:56px;">No Img</div>`;

        card.innerHTML = `
            <div class="purchased-card-top">
                ${imgHtml}
                <div>
                    <div><strong>${escapeHtml(order.name)}</strong> × ${order.qty}</div>
                    <div class="stat-sub"><span class="money-value"><strong>${formatMoney(order.totalPrice)}</strong></span> · ${order.date}</div>
                </div>
            </div>
            <span class="status-pill ${order.received ? 'status-received' : 'status-pending'}">
                ${order.received ? '✔ Received' : '⏳ Pending Receipt'}
            </span>
            ${!order.received
                ? `<button type="button" class="receive-btn" data-order-id="${order.id}">Mark as Received</button>`
                : `<span class="stat-sub">Marked received</span>`
            }
        `;

        const receiveBtn = card.querySelector('.receive-btn');
        if (receiveBtn) {
            receiveBtn.addEventListener('click', () => {
                order.received = true;
                renderPurchasedOrders();
                persistAll();
                showToast(`"${order.name}" marked as received!`);
            });
        }

        purchasedItemsGrid.appendChild(card);
    });
}

// --- HISTORY & EXPANDED LOG ---
function appendHistoryItemRow(receiptId) {
    const receipt = activeReceiptCache[receiptId];
    if (!receipt) return;

    const li = document.createElement('li');
    li.setAttribute('data-id', receiptId);

    const totalQty = receipt.items.reduce((s, item) => s + (item.qty || 1), 0);
    const label = totalQty === 1 ? receipt.items[0].name : `${totalQty} Items`;

    li.innerHTML = `
        <span class="history-name">${escapeHtml(label)}</span>
        <div style="display:flex;gap:4px;align-items:center;">
            <button type="button" class="receipt-view-btn" data-id="${receiptId}">🧾 View</button>
            <button type="button" class="receipt-reorder-btn" data-id="${receiptId}">🔄 Reorder</button>
        </div>
        <div class="history-price-group">
            <span class="history-price money-value">${formatMoney(receipt.totalAmount)}</span>
            <span class="history-date">${receipt.date}</span>
            <button type="button" class="history-delete-btn" title="Delete Purchase Log">&times;</button>
        </div>
    `;

    historyList.appendChild(li);

    li.querySelector('.receipt-view-btn').addEventListener('click', () => openReceiptReview(receiptId));
    li.querySelector('.receipt-reorder-btn').addEventListener('click', () => triggerReceiptReorder(receiptId));
    li.querySelector('.history-delete-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        delete activeReceiptCache[receiptId];
        li.remove();
        updateAccountUI();
        persistAll();
    });
}

expandHistoryButton.addEventListener('click', function() {
    const receipts = Object.values(activeReceiptCache).reverse();
    if (receipts.length === 0) {
        expandedLogBody.innerHTML = `<p class="muted-sub">No purchase history logs yet.</p>`;
    } else {
        expandedLogBody.innerHTML = receipts.map(rcpt => {
            const rowsHtml = rcpt.items.map(it => {
                const thumb = it.photo
                    ? `<img src="${it.photo}" alt="${escapeHtml(it.name)}" class="receipt-item-thumb">`
                    : `<span class="no-thumb" style="width:30px;height:30px;">Img</span>`;
                return `
                    <div class="receipt-item-row">
                        <div class="receipt-item-left">
                            ${thumb}
                            <span>${it.qty > 1 ? `${it.qty}x ` : ''}${escapeHtml(it.name)}</span>
                        </div>
                        <strong class="money-value">${formatMoney(it.totalPrice)}</strong>
                    </div>
                `;
            }).join('');

            return `
                <div class="expanded-receipt-card">
                    <div class="expanded-receipt-top">
                        <div>
                            <strong>Receipt · ${rcpt.date}</strong>
                            <span class="stat-sub">(${rcpt.items.length} line item(s))</span>
                        </div>
                        <div style="display:flex;gap:8px;align-items:center;">
                            <strong class="money-value">${formatMoney(rcpt.totalAmount)}</strong>
                            <button type="button" class="receipt-view-btn" onclick="openReceiptReview('${rcpt.id}')">Receipt</button>
                            <button type="button" class="receipt-reorder-btn" onclick="triggerReceiptReorder('${rcpt.id}')">Reorder</button>
                        </div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:8px;">${rowsHtml}</div>
                </div>
            `;
        }).join('');
    }
    openModal(expandedLogModal);
});

function openReceiptReview(receiptId) {
    const targetData = activeReceiptCache[receiptId];
    if (!targetData) return;

    currentOpenReceiptId = receiptId;
    receiptModalDate.innerText = targetData.date;
    receiptModalTotal.innerText = formatMoney(targetData.totalAmount);
    receiptModalItems.innerHTML = "";

    targetData.items.forEach(product => {
        const itemRow = document.createElement('div');
        itemRow.className = 'receipt-item-row';
        const thumbHtml = product.photo
            ? `<img src="${product.photo}" alt="${escapeHtml(product.name)}" class="receipt-item-thumb">`
            : "";
        const label = product.qty > 1 ? `${product.qty}x ${product.name}` : product.name;

        itemRow.innerHTML = `
            <div class="receipt-item-left">
                ${thumbHtml}
                <span>${escapeHtml(label)}</span>
            </div>
            <strong class="money-value">${formatMoney(product.totalPrice)}</strong>
        `;
        receiptModalItems.appendChild(itemRow);
    });

    openModal(receiptModal);
}

printReceiptBtn.addEventListener('click', function() {
    if (!currentOpenReceiptId) return;
    const receiptData = activeReceiptCache[currentOpenReceiptId];
    if (!receiptData) return;

    const itemsHtml = receiptData.items.map(item => {
        const label = item.qty > 1 ? `${item.qty}x ${item.name}` : item.name;
        return `<div style="display:flex;justify-content:space-between;margin-bottom:8px;"><span>${escapeHtml(label)}</span><strong style="color:#16a34a;">${formatMoney(item.totalPrice)}</strong></div>`;
    }).join('');

    const printWindow = window.open('', '_blank', 'width=400,height=600');
    printWindow.document.write(`
        <html><head><title>Receipt_${receiptData.id}</title></head>
        <body style="font-family:sans-serif;padding:20px;">
            <h3 style="text-align:center;">Transaction Receipt</h3>
            <p style="text-align:center;color:#666;">${receiptData.date}</p>
            <hr>${itemsHtml}<hr>
            <div style="display:flex;justify-content:space-between;font-weight:bold;">
                <span>Grand Total:</span><span style="color:#16a34a;">${formatMoney(receiptData.totalAmount)}</span>
            </div>
            <script>window.onload=function(){window.print();window.close();};<\/script>
        </body></html>
    `);
    printWindow.document.close();
});

function triggerReceiptReorder(receiptId) {
    const receiptData = activeReceiptCache[receiptId];
    if (!receiptData) return;

    receiptData.items.forEach(item => {
        appendProductRow(item.name, item.basePrice, item.qty, true, item.photo || null);
    });

    calculateTotal();
    saveLocalStorageData();
    switchView('purchase');
    showToast("Items added to Purchase Page!");
}

clearButton.addEventListener('click', function() {
    tableBody.innerHTML = "";
    calculateTotal();
    saveLocalStorageData();
});

clearHistoryButton.addEventListener('click', function() {
    historyList.innerHTML = "";
    activeReceiptCache = {};
    updateAccountUI();
    persistAll();
});

// --- PERSISTENCE (PHP API + LOCALSTORAGE FALLBACK) ---
function getCurrentProductsPayload() {
    const arr = [];
    tableBody.querySelectorAll('tr').forEach(row => {
        const cb = row.querySelector('.product-checkbox');
        arr.push({
            name: row.querySelector('.row-product-name').innerText,
            basePrice: parseFloat(cb.getAttribute('data-base-price')) || 0,
            qty: parseInt(row.querySelector('.qty-input').value, 10) || 1,
            checked: cb.checked,
            photo: row._photoData || null
        });
    });
    return arr;
}

function saveLocalStorageData() {
    localStorage.setItem('storedProducts', JSON.stringify(getCurrentProductsPayload()));
    persistToPhp();
}

function persistAll() {
    localStorage.setItem('storedProducts', JSON.stringify(getCurrentProductsPayload()));
    localStorage.setItem('storedReceiptCache', JSON.stringify(activeReceiptCache));
    localStorage.setItem('storedPurchasedOrders', JSON.stringify(purchasedOrders));
    localStorage.setItem('storedAccountState', JSON.stringify(accountState));
    persistToPhp();
}

async function persistToPhp() {
    if (!phpAvailable) return;
    try {
        await fetch('api.php?action=save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                account: accountState,
                products: getCurrentProductsPayload(),
                receipts: activeReceiptCache,
                purchasedOrders
            })
        });
    } catch (_) {
        // Silent fallback to localStorage
    }
}

function hydrateState(data) {
    if (data.account) {
        accountState = { ...accountState, ...data.account };
    }
    if (Array.isArray(data.products)) {
        tableBody.innerHTML = "";
        data.products.forEach(p => appendProductRow(p.name, p.basePrice, p.qty, p.checked, p.photo || null));
    }
    if (data.receipts && typeof data.receipts === 'object' && !Array.isArray(data.receipts)) {
        activeReceiptCache = data.receipts;
        historyList.innerHTML = "";
        Object.keys(activeReceiptCache).forEach(id => appendHistoryItemRow(id));
    }
    if (Array.isArray(data.purchasedOrders)) {
        purchasedOrders = data.purchasedOrders;
    }
    renderPurchasedOrders();
    updateAccountUI();
    calculateTotal();
}

async function loadAllData() {
    const localData = {
        account: JSON.parse(localStorage.getItem('storedAccountState') || 'null'),
        products: JSON.parse(localStorage.getItem('storedProducts') || 'null'),
        receipts: JSON.parse(localStorage.getItem('storedReceiptCache') || 'null'),
        purchasedOrders: JSON.parse(localStorage.getItem('storedPurchasedOrders') || 'null')
    };
    hydrateState(localData);

    try {
        const res = await fetch('api.php?action=load', { cache: 'no-store' });
        if (res.ok) {
            const serverData = await res.json();
            if (serverData && serverData.ok) {
                phpAvailable = true;
                if (serverData.hasSavedState) {
                    hydrateState(serverData.state);
                } else {
                    persistToPhp();
                }
                updateAccountUI();
            }
        }
    } catch (_) {
        phpAvailable = false;
        updateAccountUI();
    }
}

function escapeHtml(str) {
    return String(str)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

loadAllData();