// DOM Element Selectors
const nameInput = document.getElementById('productName');
const priceInput = document.getElementById('productPrice');
const tableBody = document.getElementById('productTableBody');
const totalPriceDisplay = document.getElementById('totalPrice');
const historyTotalDisplay = document.getElementById('historyTotal'); 
const addButton = document.getElementById('addBtn');
const clearButton = document.getElementById('clearBtn');
const purchaseButton = document.getElementById('purchaseBtn');
const clearHistoryButton = document.getElementById('clearHistoryBtn'); 
const historyList = document.getElementById('historyList');

// Custom Alert Modal Selectors
const alertOverlay = document.getElementById('customAlert');
const alertIconText = document.getElementById('alertIconText');
const alertIconContainer = document.getElementById('alertIconContainer');
const alertMessageText = document.getElementById('alertMessageText');
const closeAlertBtn = document.getElementById('closeAlertBtn');

// Receipt Viewer Modal Selectors
const receiptModal = document.getElementById('receiptModal');
const receiptModalDate = document.getElementById('receiptModalDate');
const receiptModalItems = document.getElementById('receiptModalItems');
const receiptModalTotal = document.getElementById('receiptModalTotal');
const closeReceiptBtn = document.getElementById('closeReceiptBtn');
const printReceiptBtn = document.getElementById('printReceiptBtn');

// Toast Notification Selectors
const toastNotification = document.getElementById('toastNotification');
const toastMessage = document.getElementById('toastMessage');

// Global memory object to hold receipt logs
let activeReceiptCache = {};
let currentOpenReceiptId = null;
let toastTimeoutToken = null; 

// --- AUTO-FADING TOAST ENGINE ---
function showToast(message) {
    toastMessage.innerText = message;
    clearTimeout(toastTimeoutToken);
    toastNotification.classList.add('show');
    toastTimeoutToken = setTimeout(() => {
        toastNotification.classList.remove('show');
    }, 2500);
}

// --- ALERT MODAL FUNCTIONS ---
function showCustomAlert(message, type = 'error') {
    alertIconContainer.classList.remove('success', 'error');
    if (type === 'success') {
        alertIconText.innerText = '✔'; 
        alertIconContainer.classList.add('success');
    } else {
        alertIconText.innerText = '✕'; 
        alertIconContainer.classList.add('error');
    }
    alertMessageText.innerText = message;
    alertOverlay.style.display = 'flex';
    closeAlertBtn.focus();
}

function closeCustomAlert() {
    alertOverlay.style.display = 'none';
}
closeAlertBtn.addEventListener('click', closeCustomAlert);

// --- RECEIPT MODAL FUNCTIONS ---
function openReceiptReview(receiptId) {
    const targetData = activeReceiptCache[receiptId];
    if (!targetData) return;

    currentOpenReceiptId = receiptId; 
    receiptModalDate.innerText = targetData.date;
    receiptModalTotal.innerText = `₱${targetData.totalAmount.toFixed(2)}`;
    
    receiptModalItems.innerHTML = "";
    targetData.items.forEach(product => {
        const itemRow = document.createElement('div');
        itemRow.className = 'receipt-item-row';
        
        const displayLabel = product.qty > 1 ? `${product.qty}x ${product.name}` : product.name;
        
        itemRow.innerHTML = `
            <span class="receipt-item-name">${displayLabel}</span>
            <span class="receipt-item-price">₱${product.totalPrice.toFixed(2)}</span>
        `;
        receiptModalItems.appendChild(itemRow);
    });

    receiptModal.style.display = 'flex';
}

function closeReceiptReview() {
    receiptModal.style.display = 'none';
    currentOpenReceiptId = null;
}
closeReceiptBtn.addEventListener('click', closeReceiptReview);

// PRINT ISOLATION ENGINE WITH QUANTITY SUPPORT
printReceiptBtn.addEventListener('click', function() {
    if (!currentOpenReceiptId) return;
    
    const receiptData = activeReceiptCache[currentOpenReceiptId];
    if (!receiptData) return;

    let itemsHtml = '';
    receiptData.items.forEach(item => {
        const displayLabel = item.qty > 1 ? `${item.qty}x ${item.name}` : item.name;
        itemsHtml += `
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px;">
                <span>${displayLabel}</span>
                <span style="font-weight: 600;">₱${item.totalPrice.toFixed(2)}</span>
            </div>
        `;
    });

    const printWindow = window.open('', '_blank', 'width=400,height=600');
    
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Receipt_${receiptData.id}</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #1e293b; background: #fff; }
                .header { text-align: center; margin-bottom: 15px; }
                .header h4 { margin: 0 0 5px 0; font-size: 18px; }
                .header p { margin: 0; font-size: 12px; color: #64748b; }
                .divider { border-top: 2px dashed #cbd5e1; margin: 15px 0; }
                .total-row { display: flex; justify-content: space-between; font-size: 16px; font-weight: bold; margin-top: 15px; }
                .total-price { color: #16a34a; }
            </style>
        </head>
        <body>
            <div class="header">
                <h4>Transaction Receipt</h4>
                <p>${receiptData.date}</p>
            </div>
            <div class="divider"></div>
            <div>${itemsHtml}</div>
            <div class="divider"></div>
            <div class="total-row">
                <span>Grand Total:</span>
                <span class="total-price">₱${receiptData.totalAmount.toFixed(2)}</span>
            </div>
            <script>
                window.onload = function() {
                    window.print();
                    window.close();
                };
            <\/script>
        </body>
        </html>
    `);
    
    printWindow.document.close();
});

// Close Modals via Keyboard Shortcut (Escape/Enter)
window.addEventListener('keydown', function(e) {
    if (alertOverlay.style.display === 'flex' && (e.key === 'Escape' || e.key === 'Enter')) {
        closeCustomAlert();
    }
    if (receiptModal.style.display === 'flex' && (e.key === 'Escape' || e.key === 'Enter')) {
        closeReceiptReview();
    }
});

// --- CORE CALCULATIONS ---
function calculateTotal() {
    let total = 0;
    const rows = tableBody.querySelectorAll('tr');
    rows.forEach(row => {
        const checkbox = row.querySelector('.product-checkbox');
        if (checkbox && checkbox.checked) {
            const totalPrice = parseFloat(checkbox.getAttribute('data-total-price'));
            total += totalPrice;
        }
    });
    totalPriceDisplay.innerText = `₱${total.toFixed(2)}`;
}

function calculateHistoryTotal() {
    let historyTotal = 0;
    Object.values(activeReceiptCache).forEach(receipt => {
        historyTotal += receipt.totalAmount;
    });
    historyTotalDisplay.innerText = `₱${historyTotal.toFixed(2)}`;
}

// --- DATA PERSISTENCE (LOCAL STORAGE) ---
function saveLocalStorageData() {
    const productsArray = [];
    const rows = tableBody.querySelectorAll('tr');
    rows.forEach(row => {
        const checkbox = row.querySelector('.product-checkbox');
        const nameCell = row.cells[1].innerText;
        const qtyInput = row.cells[2].querySelector('.qty-input');
        const qty = qtyInput ? parseInt(qtyInput.value) || 1 : 1;
        const basePrice = parseFloat(checkbox.getAttribute('data-base-price'));
        const isChecked = checkbox.checked;
        productsArray.push({ name: nameCell, basePrice: basePrice, qty: qty, checked: isChecked });
    });
    localStorage.setItem('storedProducts', JSON.stringify(productsArray));
}

function saveHistoryData() {
    localStorage.setItem('storedReceiptCache', JSON.stringify(activeReceiptCache));
}

// --- RENDER FUNCTIONS ---
function appendProductRow(name, basePrice, qty, isChecked) {
    const totalPrice = basePrice * qty;
    const newRow = document.createElement('tr');
    
    newRow.innerHTML = `
        <td><input type="checkbox" class="product-checkbox" data-base-price="${basePrice}" data-total-price="${totalPrice}" ${isChecked ? 'checked' : ''}></td>
        <td>${name}</td>
        <td><input type="number" class="qty-input" value="${qty}" min="1"></td>
        <td class="price-cell">₱${totalPrice.toFixed(2)}</td>
        <td><button class="delete-btn" title="Remove Item">&times;</button></td>
    `;
    tableBody.appendChild(newRow);

    const checkbox = newRow.querySelector('.product-checkbox');
    const qtyInput = newRow.querySelector('.qty-input');
    const priceCell = newRow.querySelector('.price-cell');

    // LIVE INTERACTIVE QUANTITY CORRECTIONS
    qtyInput.addEventListener('input', function() {
        let currentQty = parseInt(qtyInput.value);
        if (isNaN(currentQty) || currentQty < 1) {
            currentQty = 1;
        }
        const newTotalPrice = basePrice * currentQty;
        priceCell.innerText = `₱${newTotalPrice.toFixed(2)}`;
        checkbox.setAttribute('data-total-price', newTotalPrice);
        calculateTotal();
        saveLocalStorageData();
    });

    checkbox.addEventListener('change', function() {
        calculateTotal();
        saveLocalStorageData();
    });

    const deleteBtn = newRow.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', function() {
        newRow.remove();
        calculateTotal();
        saveLocalStorageData();
    });
}

// BULK REORDER ROUTER INSTANTIATION
function appendHistoryItemRow(receiptId) {
    const receipt = activeReceiptCache[receiptId];
    if (!receipt) return;

    const li = document.createElement('li');
    li.setAttribute('data-id', receiptId);

    let overallItemsCount = 0;
    receipt.items.forEach(item => overallItemsCount += item.qty);

    const summaryLabel = overallItemsCount === 1 
        ? `${receipt.items[0].name}` 
        : `${overallItemsCount} Items`;

    li.innerHTML = `
        <span class="history-name">${summaryLabel}</span>
        <div style="display: flex; gap: 4px; align-items: center;">
            <button class="receipt-view-btn" data-id="${receiptId}">🧾 View</button>
            <button class="receipt-reorder-btn" data-id="${receiptId}">🔄 Reorder</button>
        </div>
        <div class="history-price-group">
            <span class="history-price">₱${receipt.totalAmount.toFixed(2)}</span>
            <span class="history-date">${receipt.date}</span>
            <button class="history-delete-btn" title="Delete Purchase Log">&times;</button>
        </div>
    `;
    
    // Append to DOM tree first to ensure robust browser scoping
    historyList.appendChild(li);

    // Bind View Modal Trigger
    li.querySelector('.receipt-view-btn').addEventListener('click', function() {
        openReceiptReview(receiptId);
    });

    // Bind Reorder Action
    li.querySelector('.receipt-reorder-btn').addEventListener('click', function() {
        triggerReceiptReorder(receiptId);
    });

    // Bind Log Removal Engine
    const deleteBtn = li.querySelector('.history-delete-btn');
    if (deleteBtn) {
        deleteBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation(); 
            
            delete activeReceiptCache[receiptId];
            li.remove();
            
            calculateHistoryTotal();
            saveHistoryData();
        });
    }
}

// REORDER INTERACTION PIPELINE
function triggerReceiptReorder(receiptId) {
    const receiptData = activeReceiptCache[receiptId];
    if (!receiptData) return;

    receiptData.items.forEach(historicalItem => {
        let duplicateFound = false;
        const currentRows = tableBody.querySelectorAll('tr');

        // Scan active purchase list table rows for matching item names
        for (let row of currentRows) {
            const existingName = row.cells[1].innerText;

            if (existingName.toLowerCase() === historicalItem.name.toLowerCase()) {
                const checkbox = row.querySelector('.product-checkbox');
                const qtyInput = row.querySelector('.qty-input');
                const priceCell = row.querySelector('.price-cell');
                
                const currentQty = parseInt(qtyInput.value) || 1;
                const basePrice = parseFloat(checkbox.getAttribute('data-base-price'));
                
                // Add old receipt quantity onto active value
                const newQty = currentQty + historicalItem.qty;
                const newTotalPrice = basePrice * newQty;
                
                qtyInput.value = newQty;
                priceCell.innerText = `₱${newTotalPrice.toFixed(2)}`;
                
                checkbox.setAttribute('data-total-price', newTotalPrice);
                checkbox.checked = true; 
                
                duplicateFound = true;
                break;
            }
        }

        // Add as a new entry if it doesn't already exist on screen
        if (!duplicateFound) {
            appendProductRow(historicalItem.name, historicalItem.basePrice, historicalItem.qty, true);
        }
    });

    // Recalculate totals and update client browser storage partitions
    calculateTotal();
    saveLocalStorageData();

    // Trigger visual feedback toast notification
    showToast("Items added back to inventory!");
}

// --- INITIALIZATION / LOAD ---
function loadAllData() {
    try {
        const storedData = localStorage.getItem('storedProducts');
        if (storedData) {
            JSON.parse(storedData).forEach(product => {
                const basePrice = product.basePrice !== undefined ? product.basePrice : product.price;
                const qty = product.qty !== undefined ? product.qty : 1;
                appendProductRow(product.name, basePrice, qty, product.checked);
            });
        }
    } catch (e) {
        localStorage.removeItem('storedProducts');
    }

    try {
        const storedReceipts = localStorage.getItem('storedReceiptCache');
        if (storedReceipts) {
            const parsed = JSON.parse(storedReceipts);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                activeReceiptCache = parsed;
                Object.keys(activeReceiptCache).forEach(id => {
                    appendHistoryItemRow(id);
                });
            } else {
                localStorage.removeItem('storedReceiptCache');
            }
        }
    } catch (e) {
        localStorage.removeItem('storedReceiptCache');
    }

    calculateTotal();
    calculateHistoryTotal(); 
}

// --- BUTTON EVENT LISTENERS ---
addButton.addEventListener('click', function() {
    const name = nameInput.value.trim();
    const price = parseFloat(priceInput.value);

    if (name === "" || isNaN(price)) {
        showCustomAlert("Oops! An error occurred. Please enter a valid product name and price.", "error");
        return;
    }

    let duplicateFound = false;
    const currentRows = tableBody.querySelectorAll('tr');
    
    for (let row of currentRows) {
        const existingName = row.cells[1].innerText;
        
        if (existingName.toLowerCase() === name.toLowerCase()) {
            const checkbox = row.querySelector('.product-checkbox');
            const qtyInput = row.querySelector('.qty-input');
            const priceCell = row.querySelector('.price-cell');
            
            const currentQty = parseInt(qtyInput.value) || 1;
            const basePrice = parseFloat(checkbox.getAttribute('data-base-price'));
            
            const newQty = currentQty + 1;
            const newTotalPrice = basePrice * newQty;
            
            qtyInput.value = newQty;
            priceCell.innerText = `₱${newTotalPrice.toFixed(2)}`;
            
            checkbox.setAttribute('data-total-price', newTotalPrice);
            checkbox.checked = true; 
            
            duplicateFound = true;
            break;
        }
    }

    if (!duplicateFound) {
        appendProductRow(name, price, 1, true);
    }

    calculateTotal();
    saveLocalStorageData();

    nameInput.value = "";
    priceInput.value = "";
    nameInput.focus();
});

purchaseButton.addEventListener('click', function() {
    const rows = tableBody.querySelectorAll('tr');
    const checkedProducts = [];
    let aggregateSum = 0;

    const options = { month: 'short', day: 'numeric' };
    const timestamp = new Date().toLocaleDateString('en-US', options);
    const uniqueId = "rcpt_" + new Date().getTime();

    rows.forEach(row => {
        const checkbox = row.querySelector('.product-checkbox');
        if (checkbox && checkbox.checked) {
            const name = row.cells[1].innerText;
            const qtyInput = row.cells[2].querySelector('.qty-input');
            const qty = qtyInput ? parseInt(qtyInput.value) || 1 : 1;
            const basePrice = parseFloat(checkbox.getAttribute('data-base-price'));
            const totalPrice = parseFloat(checkbox.getAttribute('data-total-price'));
            
            checkedProducts.push({ name: name, qty: qty, basePrice: basePrice, totalPrice: totalPrice });
            aggregateSum += totalPrice;

            row.remove();
        }
    });

    if (checkedProducts.length > 0) {
        activeReceiptCache[uniqueId] = {
            id: uniqueId,
            date: timestamp,
            items: checkedProducts,
            totalAmount: aggregateSum
        };

        appendHistoryItemRow(uniqueId);
        
        calculateTotal();       
        calculateHistoryTotal(); 
        saveLocalStorageData(); 
        saveHistoryData();     

        showToast(`Purchase logged: ₱${aggregateSum.toFixed(2)}`);
    } else {
        showCustomAlert("Please check at least one product box to mark as purchased!", "error");
    }
});

clearButton.addEventListener('click', function() {
    tableBody.innerHTML = "";
    calculateTotal();
    localStorage.removeItem('storedProducts');
});

clearHistoryButton.addEventListener('click', function() {
    historyList.innerHTML = "";
    activeReceiptCache = {}; 
    calculateHistoryTotal();               
    localStorage.removeItem('storedReceiptCache'); 
});

loadAllData();