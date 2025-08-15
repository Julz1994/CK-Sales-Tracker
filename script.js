document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const addProductForm = document.getElementById('add-product-form');
    const newProductNameInput = document.getElementById('new-product-name');
    const productListBody = document.getElementById('product-list-body');
    const productManagementHeader = document.querySelector('.product-management .collapsible-header');
    const productManagementContent = document.querySelector('.product-management .collapsible-content');
    // Transaction form elements
    const addItemForm = document.getElementById('add-item-form');
    const customerNameInput = document.getElementById('customer-name');
    const saleDateInput = document.getElementById('sale-date');
    const itemCategorySelect = document.getElementById('item-category');
    // Current order display
    const currentOrderList = document.getElementById('current-order-list');
    const currentOrderTotalEl = document.getElementById('current-order-total');
    const saveTransactionBtn = document.getElementById('save-transaction-btn');
    // Completed transactions display
    const transactionsList = document.getElementById('transactions-list');
    const totalRevenueEl = document.getElementById('total-revenue');
    const filterMonth = document.getElementById('filter-month');
    const clearFiltersBtn = document.getElementById('clear-filters');
    const salesChartCanvas = document.getElementById('sales-chart');
    const chartContainerHeader = document.querySelector('.chart-container .collapsible-header');
    const chartContainerContent = document.querySelector('.chart-container .collapsible-content');

    // --- State ---
    const allSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
    const defaultProducts = [
        { id: 1, name: 'T-Shirt', sizes: [...allSizes], suppliers: ['Default Supplier'] },
        { id: 2, name: 'Polo Shirt', sizes: ['S', 'M', 'L', 'XL'], suppliers: ['Default Supplier'] }
    ];

    // This function safely loads products and migrates old data if necessary
    const migrateAndLoadProducts = () => {
        const stored = localStorage.getItem('products');
        if (!stored) return defaultProducts;

        try {
            const parsed = JSON.parse(stored);
            // Check if it's the old format (an array of strings)
            if (parsed.length > 0 && typeof parsed[0] === 'string') {
                return parsed.map((name, index) => ({ id: Date.now() + index, name, sizes: [...allSizes], suppliers: [] }));
            }
            return parsed.length > 0 ? parsed : defaultProducts;
        } catch (error) {
            return defaultProducts; // In case of corrupted data
        }
    };
    let products = migrateAndLoadProducts();
    let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    let currentOrder = { customerName: '', date: '', items: [] };
    let currentFilters = { month: 'all' };
    let salesChart = null;

    // --- Functions ---

    const saveProducts = () => {
        localStorage.setItem('products', JSON.stringify(products));
    };

    const saveTransactions = () => {
        localStorage.setItem('transactions', JSON.stringify(transactions));
    };

    const calculateItemsTotal = (items) => {
        return items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    };

    // Sets the total revenue display
    const setTotalRevenueDisplay = (total) => {
        totalRevenueEl.textContent = total.toFixed(2);
    };

    const renderProducts = () => {
        // 1. Populate the size checkboxes in the "Add Product" form
        const sizeCheckboxContainer = document.getElementById('new-product-sizes');
        sizeCheckboxContainer.innerHTML = allSizes.map(size => `
            <label>
                <input type="checkbox" value="${size}" checked> ${size}
            </label>
        `).join('');

        // 2. Populate the product table
        productListBody.innerHTML = '';
        products.forEach(product => {
            const row = document.createElement('tr');
            const sizesHtml = product.sizes.map(s => `<span class="tag">${s}</span>`).join(' ');
            const suppliersHtml = product.suppliers.map(s => `<span class="tag">${escapeHTML(s)}</span>`).join(' ');

            row.innerHTML = `
                <td>${escapeHTML(product.name)}</td>
                <td class="product-tags">${sizesHtml || 'None'}</td>
                <td class="product-tags">${suppliersHtml || 'None'}</td>
                <td>
                    <button class="delete-btn delete-product-btn" data-id="${product.id}">&times;</button>
                </td>
            `;
            productListBody.appendChild(row);
        });

        // 3. Populate the category dropdown in the sales form
        const currentCategory = itemCategorySelect.value;
        itemCategorySelect.innerHTML = '';
        if (products.length === 0) {
            itemCategorySelect.innerHTML = '<option value="" disabled>-- Add a product first --</option>';
        } else {
            products.forEach(product => {
                const option = document.createElement('option', { value: product });
                option.value = product.name;
                option.textContent = product.name;
                itemCategorySelect.appendChild(option);
            });
        }
        itemCategorySelect.value = currentCategory;
    };

    const updateSizeDropdown = () => {
        const selectedProductName = itemCategorySelect.value;
        const product = products.find(p => p.name === selectedProductName);
        const sizeSelect = document.getElementById('item-size');

        sizeSelect.innerHTML = ''; // Clear existing options
        const sizesToShow = (product && product.sizes.length > 0) ? product.sizes : allSizes;

        sizesToShow.forEach(size => {
            const option = document.createElement('option');
            option.value = size;
            option.textContent = size;
            sizeSelect.appendChild(option);
        });
    };

    const renderCurrentOrder = () => {
        currentOrderList.innerHTML = '';
        if (currentOrder.items.length === 0) {
            currentOrderList.innerHTML = '<tr><td colspan="5" style="text-align:center;">No items added yet.</td></tr>';
        } else {
            currentOrder.items.forEach(item => {
                const itemRow = document.createElement('tr');
                const itemTotal = item.price * item.quantity;
                const productName = `${item.category} (${item.size})`;
                itemRow.innerHTML = `
                    <td>${escapeHTML(productName)}</td>
                    <td>$${parseFloat(item.price).toFixed(2)}</td>
                    <td>${parseInt(item.quantity)}</td>
                    <td>$${itemTotal.toFixed(2)}</td>
                    <td><button class="delete-btn delete-item-btn" data-id="${item.id}">&times;</button></td>
                `;
                currentOrderList.appendChild(itemRow);
            });
        }
        const total = calculateItemsTotal(currentOrder.items);
        currentOrderTotalEl.textContent = total.toFixed(2);
    };

    const resetCurrentOrder = () => {
        currentOrder = { customerName: '', date: '', items: [] };
        customerNameInput.value = '';
        setDefaultDate();
        renderCurrentOrder();
        customerNameInput.focus();
    };

    const populateMonthFilter = () => {
        const months = new Set();
        transactions.forEach(sale => {
            // Get YYYY-MM from the date string
            const month = sale.date.substring(0, 7);
            months.add(month);
        });

        // Preserve the current filter selection
        const selectedMonth = filterMonth.value;
        filterMonth.innerHTML = '<option value="all">All Months</option>';
        
        // Sort months chronologically and add them as options
        Array.from(months).sort().reverse().forEach(month => {
            const option = document.createElement('option');
            option.value = month;
            // Format for display, e.g., "October 2023"
            const [year, monthNum] = month.split('-');
            const date = new Date(year, monthNum - 1);
            option.textContent = date.toLocaleString('default', { month: 'long', year: 'numeric' });
            filterMonth.appendChild(option);
        });

        // Restore selection if it still exists
        filterMonth.value = selectedMonth;
    };

    const renderTransactions = () => {
        transactionsList.innerHTML = '';

        // Apply filters
        const filteredTransactions = transactions.filter(transaction => {
            if (currentFilters.month === 'all') {
                return true; // No month filter applied
            }
            return transaction.date.startsWith(currentFilters.month);
        });

        // Sort by date, newest first
        filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        if (filteredTransactions.length === 0) {
            transactionsList.innerHTML = '<tr><td colspan="5" style="text-align:center;">No transactions match the current filters.</td></tr>';
        } else {
            filteredTransactions.forEach(transaction => {
                const transactionRow = document.createElement('tr');
                const transactionTotal = calculateItemsTotal(transaction.items);

                transactionRow.innerHTML = `
                    <td>${escapeHTML(transaction.date)}</td>
                    <td>${escapeHTML(transaction.customerName)}</td>
                    <td>${transaction.items.length}</td>
                    <td>$${transactionTotal.toFixed(2)}</td>
                    <td><button class="delete-btn delete-transaction-btn" data-id="${transaction.id}">Delete</button></td>
                `;
                transactionsList.appendChild(transactionRow);
            });
        }
        const totalRevenueOfFiltered = filteredTransactions.reduce((sum, t) => sum + calculateItemsTotal(t.items), 0);
        setTotalRevenueDisplay(totalRevenueOfFiltered);
        populateMonthFilter();
    };

    const renderSalesChart = () => {
        const monthlySales = {};

        // 1. Aggregate sales by month (YYYY-MM)
        transactions.forEach(transaction => {
            const month = transaction.date.substring(0, 7); // e.g., "2023-11"
            const total = calculateItemsTotal(transaction.items);
            monthlySales[month] = (monthlySales[month] || 0) + total;
        });

        // 2. Prepare data for Chart.js, sorted by month
        const sortedMonths = Object.keys(monthlySales).sort();
        const labels = sortedMonths.map(month => {
            const [year, monthNum] = month.split('-');
            const date = new Date(year, monthNum - 1);
            return date.toLocaleString('default', { month: 'long', year: 'numeric' });
        });
        const data = sortedMonths.map(month => monthlySales[month]);

        // 3. Create dynamic colors to highlight the filtered month
        const backgroundColors = sortedMonths.map(month => {
            if (currentFilters.month !== 'all' && month === currentFilters.month) {
                return 'rgba(40, 167, 69, 0.7)'; // Highlight color (green)
            }
            return 'rgba(0, 123, 255, 0.6)'; // Default color (blue)
        });
        const borderColors = sortedMonths.map(month => {
            if (currentFilters.month !== 'all' && month === currentFilters.month) {
                return 'rgba(40, 167, 69, 1)'; // Highlight border
            }
            return 'rgba(0, 123, 255, 1)'; // Default border
        });

        // 4. Destroy old chart instance before drawing a new one
        if (salesChart) {
            salesChart.destroy();
        }

        // 5. Render the new chart
        salesChart = new Chart(salesChartCanvas, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Total Sales',
                    data: data,
                    backgroundColor: backgroundColors,
                    borderColor: borderColors,
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 500 // Smooth transition on update
                },
                scales: {
                    y: { beginAtZero: true, ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(224, 224, 224, 0.1)' } },
                    x: { ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(224, 224, 224, 0.1)' } }
                },
                plugins: {
                    legend: { labels: { color: '#e0e0e0' } },
                    tooltip: {
                        callbacks: { label: (context) => `Sales: $${context.parsed.y.toFixed(2)}` }
                    }
                }
            }
        });
    };

    // Reusable function to set up a collapsible section
    const initializeCollapsible = (header, content, storageKey) => {
        // Add click listener
        header.addEventListener('click', () => {
            const isNowCollapsed = content.classList.toggle('collapsed');
            header.classList.toggle('collapsed');
            const icon = header.querySelector('.toggle-icon');
            
            if (isNowCollapsed) {
                icon.textContent = '+';
                content.style.maxHeight = null;
                localStorage.setItem(storageKey, 'true');
            } else {
                icon.textContent = '−';
                content.style.maxHeight = content.scrollHeight + "px";
                localStorage.setItem(storageKey, 'false');
            }
        });

        // Set initial state from localStorage after content has rendered
        const isCollapsed = localStorage.getItem(storageKey) === 'true';
        if (isCollapsed) {
            header.click(); // Simulate a click to collapse it correctly
        }
    };

    // Utility to prevent XSS by escaping HTML characters
    const escapeHTML = (str) => {
        const p = document.createElement('p');
        p.appendChild(document.createTextNode(str));
        return p.innerHTML;
    };

    // Set the default date for the date input to today
    const setDefaultDate = () => {
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
        const dd = String(today.getDate()).padStart(2, '0');
        saleDateInput.value = `${yyyy}-${mm}-${dd}`;
    };

    // --- Event Listeners ---

    // Handle adding a new product
    addProductForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const productName = newProductNameInput.value.trim();
        if (productName && !products.find(p => p.name.toLowerCase() === productName.toLowerCase())) {
            const selectedSizes = Array.from(document.querySelectorAll('#new-product-sizes input:checked')).map(cb => cb.value);
            const suppliers = document.getElementById('new-product-suppliers').value.split(',')
                .map(s => s.trim()).filter(Boolean);

            const newProduct = {
                id: Date.now(),
                name: productName,
                sizes: selectedSizes,
                suppliers: suppliers
            };

            products.push(newProduct);
            products.sort((a, b) => a.name.localeCompare(b.name)); // Keep list sorted
            saveProducts();
            renderProducts();
            updateSizeDropdown();
            addProductForm.reset();
            if (!productManagementContent.classList.contains('collapsed')) {
                productManagementContent.style.maxHeight = productManagementContent.scrollHeight + "px";
            }
        } else if (productName) {
            alert(`Product "${productName}" already exists.`);
        }
    });

    productListBody.addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-product-btn')) {
            const idToDelete = parseInt(e.target.dataset.id);
            products = products.filter(p => p.id !== idToDelete);
            saveProducts();
            renderProducts();
            updateSizeDropdown();
            if (!productManagementContent.classList.contains('collapsed')) {
                productManagementContent.style.maxHeight = productManagementContent.scrollHeight + "px";
            }
            // Also remove product from any items in current order
            currentOrder.items = currentOrder.items.filter(item => item.category !== productToDelete);
            renderCurrentOrder();
        }
    });

    addItemForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!customerNameInput.value.trim() || !saleDateInput.value) {
            alert('Please enter a customer name and date for the transaction first.');
            customerNameInput.focus();
            return;
        }

        const newItem = {
            id: Date.now(), // Unique ID for the item in this order
            category: document.getElementById('item-category').value,
            size: document.getElementById('item-size').value,
            price: parseFloat(document.getElementById('item-price').value),
            quantity: parseInt(document.getElementById('item-quantity').value),
        };

        currentOrder.items.push(newItem);
        renderCurrentOrder();
        addItemForm.reset();
    });

    currentOrderList.addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-item-btn')) {
            const itemIdToDelete = parseInt(e.target.dataset.id);
            currentOrder.items = currentOrder.items.filter(item => item.id !== itemIdToDelete);
            renderCurrentOrder();
        }
    });

    saveTransactionBtn.addEventListener('click', () => {
        if (!customerNameInput.value.trim() || !saleDateInput.value || currentOrder.items.length === 0) {
            alert('A transaction requires a customer, date, and at least one item.');
            return;
        }
        const newTransaction = {
            id: Date.now(),
            customerName: customerNameInput.value.trim(),
            date: saleDateInput.value,
            items: currentOrder.items
        };
        transactions.push(newTransaction);
        saveTransactions();
        renderTransactions();
        renderSalesChart();
        resetCurrentOrder();
    });

    transactionsList.addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-transaction-btn')) {
            const idToDelete = parseInt(e.target.getAttribute('data-id'));
            transactions = transactions.filter(t => t.id !== idToDelete);
            saveTransactions();
            renderTransactions();
            renderSalesChart();
        }
    });

    // Handle month filter change
    filterMonth.addEventListener('change', (e) => {
        currentFilters.month = e.target.value;
        renderTransactions();
        renderSalesChart();
    });

    // Handle clearing filters
    clearFiltersBtn.addEventListener('click', () => {
        currentFilters.month = 'all';
        filterMonth.value = 'all';
        renderTransactions();
        renderSalesChart();
    });

    // Link category changes to the size dropdown
    itemCategorySelect.addEventListener('change', updateSizeDropdown);

    // --- Initial Setup ---
    setDefaultDate();
    renderProducts();
    updateSizeDropdown(); // Set initial sizes
    renderTransactions();
    renderSalesChart(); // Initial chart render
    renderCurrentOrder();

    // Initialize all collapsible sections after content is rendered
    initializeCollapsible(productManagementHeader, productManagementContent, 'productsCollapsed');
    initializeCollapsible(chartContainerHeader, chartContainerContent, 'chartCollapsed');
});

// Add some basic styling for the delete button via JS to keep it self-contained
const style = document.createElement('style');
style.innerHTML = `
    .delete-btn, .delete-product-btn { background-color: #e74c3c; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; transition: background-color 0.2s; }
    .delete-btn:hover, .delete-product-btn:hover { background-color: #c0392b; }
    .delete-product-btn, .delete-item-btn { padding: 0; width: 20px; height: 20px; border-radius: 50%; line-height: 20px; }
`;
document.head.appendChild(style);