document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const addProductForm = document.getElementById('add-product-form');
    const productListBody = document.getElementById('product-list-body');
    const itemCategoryDropdown = document.getElementById('item-category');
    const saleDateInput = document.getElementById('sale-date');
    const setDateNowBtn = document.getElementById('set-date-now-btn');
    const itemColorDropdown = document.getElementById('item-color');
    const itemSizeDropdown = document.getElementById('item-size');
    const itemPriceInput = document.getElementById('item-price');
    const addItemForm = document.getElementById('add-item-form');
    const currentOrderList = document.getElementById('current-order-list');
    const currentOrderTotalSpan = document.getElementById('current-order-total');
    const saveTransactionBtn = document.getElementById('save-transaction-btn');
    const transactionsList = document.getElementById('transactions-list');
    const customerNameInput = document.getElementById('customer-name');
    const transactionDetailsForm = document.getElementById('transaction-details-form');
    const salesChartCanvas = document.getElementById('sales-chart');
    const filterMonthDropdown = document.getElementById('filter-month');
    const clearFiltersBtn = document.getElementById('clear-filters');
    const totalRevenueSpan = document.getElementById('total-revenue');
    const editProductModal = document.getElementById('edit-product-modal');
    const editProductForm = document.getElementById('edit-product-form');
    const closeEditModalBtn = document.getElementById('close-edit-modal-btn');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');

    // --- State Management ---
    // Load products from localStorage or initialize as an empty array
    let products = JSON.parse(localStorage.getItem('products')) || [];
    let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    let currentTransactionItems = [];
    let editingProductIndex = null;
    let salesChart;

    // --- Functions ---

    /**
     * Saves the current products array to localStorage.
     */
    const saveProducts = () => {
        localStorage.setItem('products', JSON.stringify(products));
    };

    /**
     * Saves the list of completed transactions to localStorage.
     */
    const saveTransactions = () => {
        localStorage.setItem('transactions', JSON.stringify(transactions));
    };

    /**
     * Formats a Date object into a YYYY-MM-DD string suitable for date inputs.
     * @param {Date} date The date to format.
     * @returns {string} The formatted date string.
     */
    const getFormattedDate = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    /**
     * Populates a dropdown select element with options.
     * @param {HTMLSelectElement} dropdown The select element to populate.
     * @param {string[]} options The array of string options.
     * @param {string} placeholder The text for the initial disabled option.
     */
    const populateDropdown = (dropdown, options, placeholder) => {
        dropdown.innerHTML = `<option value="" disabled selected>${placeholder}</option>`;
        if (options && options.length > 0) {
            options.forEach(opt => {
                const optionEl = document.createElement('option');
                optionEl.value = opt;
                optionEl.textContent = opt;
                dropdown.appendChild(optionEl);
            });
            dropdown.disabled = false;
        } else {
            // If no options, show N/A and disable
            dropdown.innerHTML = `<option value="" disabled selected>N/A</option>`;
            dropdown.disabled = true;
        }
    };

    /**
     * Updates the product dropdown in the "Add Items to Transaction" form.
     */
    const updateProductDropdowns = () => {
        itemCategoryDropdown.innerHTML = '<option value="" disabled selected>Select a product</option>'; // Reset
        products.forEach(product => {
            const option = document.createElement('option');
            option.value = product.name;
            option.textContent = product.name;
            // Store price and sizes data on the option element for later use
            option.dataset.price = product.price;
            option.dataset.sizes = JSON.stringify(product.sizes);
            option.dataset.colors = JSON.stringify(product.colors);
            itemCategoryDropdown.appendChild(option);
        });
    };

    /**
     * Renders the list of products into the "Existing Products" table.
     */
    const renderProducts = () => {
        productListBody.innerHTML = ''; // Clear existing table rows

        if (products.length === 0) {
            productListBody.innerHTML = '<tr class="empty-row"><td colspan="6">No products have been added yet.</td></tr>';
            updateProductDropdowns();
            return;
        }

        products.forEach((product, index) => {
            const row = document.createElement('tr');
            row.dataset.index = index; // Add index for easy deletion

            const colorsHtml = product.colors.map(color => `<span class="tag">${color}</span>`).join(' ');
            const sizesHtml = product.sizes.map(size => `<span class="tag">${size}</span>`).join(' ');
            const suppliersHtml = product.suppliers.map(sup => `<span class="tag">${sup}</span>`).join(' ');

            row.innerHTML = `
                <td>${product.name}</td>
                <td>₱${product.price.toFixed(2)}</td>
                <td class="product-tags">${colorsHtml || 'N/A'}</td>
                <td class="product-tags">${sizesHtml || 'N/A'}</td>
                <td class="product-tags">${suppliersHtml || 'N/A'}</td>
                <td>
                    <div class="product-actions">
                        <button class="edit-product-btn">Edit</button>
                        <button class="delete-product-btn">Delete</button>
                    </div>
                </td>
            `;
            productListBody.appendChild(row);
        });

        updateProductDropdowns();
    };

    /**
     * Handles the submission of the "Add Product" form.
     */
    const handleAddProduct = (e) => {
        e.preventDefault();

        // Get form data
        const name = document.getElementById('new-product-name').value.trim();
        const price = parseFloat(document.getElementById('new-product-price').value);
        const suppliers = document.getElementById('new-product-suppliers').value.split(',').map(s => s.trim()).filter(s => s);
        const selectedSizes = Array.from(document.querySelectorAll('#new-product-sizes input[name="size"]:checked')).map(cb => cb.value);
        const selectedColors = Array.from(document.querySelectorAll('#new-product-colors input[name="color"]:checked')).map(cb => cb.value);

        if (!name || !price) {
            alert('Product Name and Price are required.');
            return;
        }

        // Create new product object
        const newProduct = { name, price, suppliers, sizes: selectedSizes, colors: selectedColors };

        products.push(newProduct);
        saveProducts();

        renderProducts();
        addProductForm.reset();
    };
    
    /**
     * Renders the items currently added to the transaction.
     */
    const renderCurrentTransaction = () => {
        currentOrderList.innerHTML = '';
        let total = 0;

        if (currentTransactionItems.length === 0) {
            currentOrderList.innerHTML = '<tr class="empty-row"><td colspan="5">No items added to the transaction.</td></tr>';
        } else {
            currentTransactionItems.forEach((item, index) => {
                const itemTotal = item.price * item.quantity;
                total += itemTotal;
                const row = document.createElement('tr');
                row.dataset.index = index;
                row.innerHTML = `
                    <td>${item.name} <br><small>(${item.color || 'N/A'}, ${item.size || 'N/A'})</small></td>
                    <td>₱${item.price.toFixed(2)}</td>
                    <td>${item.quantity}</td>
                    <td>₱${itemTotal.toFixed(2)}</td>
                    <td><button class="delete-product-btn delete-order-item-btn">Delete</button></td>
                `;
                currentOrderList.appendChild(row);
            });
        }
        currentOrderTotalSpan.textContent = total.toFixed(2);
    };

    /**
     * Renders the list of completed transactions into the table.
     */
    const renderCompletedTransactions = (transactionsToRender) => {
        transactionsList.innerHTML = '';

        if (transactionsToRender.length === 0) {
            transactionsList.innerHTML = '<tr class="empty-row"><td colspan="5">No completed transactions found.</td></tr>';
            return;
        }

        transactionsToRender.forEach((transaction) => {
            const row = document.createElement('tr');
            row.dataset.id = transaction.id; // Use a unique ID

            const itemsHtml = transaction.items.map(item =>
                `<li>${item.quantity}x ${item.name} (${item.color || 'N/A'}, ${item.size || 'N/A'})</li>`
            ).join('');

            row.innerHTML = `
                <td>${transaction.date}</td>
                <td>${transaction.customer}</td>
                <td><ul class="transaction-item-list">${itemsHtml}</ul></td>
                <td>₱${transaction.total.toFixed(2)}</td>
                <td><button class="delete-product-btn delete-transaction-btn">Delete</button></td>
            `;
            transactionsList.appendChild(row);
        });
    };

    /**
     * Updates the sales chart, filter options, and revenue total based on transaction data.
     * @param {object[]} transactionsToDisplay The transactions to be displayed and analyzed.
     */
    const updateDashboard = (transactionsToDisplay) => {
        // 1. Update Month Filter Dropdown based on all transactions
        const existingMonths = [...new Set(transactions.map(t => t.date.substring(0, 7)))].sort().reverse();
        const currentFilter = filterMonthDropdown.value;
        filterMonthDropdown.innerHTML = '<option value="all">All Months</option>';
        existingMonths.forEach(month => {
            const option = document.createElement('option');
            option.value = month;
            // Format for display, e.g., "2023-12" -> "December 2023"
            const [year, monthNum] = month.split('-');
            const date = new Date(year, monthNum - 1);
            option.textContent = date.toLocaleString('default', { month: 'long', year: 'numeric' });
            filterMonthDropdown.appendChild(option);
        });
        filterMonthDropdown.value = currentFilter; // Preserve selection after re-rendering

        // 2. Aggregate data for the chart from the filtered transactions
        const monthlySales = {};
        transactionsToDisplay.forEach(t => {
            const month = t.date.substring(0, 7); // YYYY-MM
            monthlySales[month] = (monthlySales[month] || 0) + t.total;
        });

        const sortedMonths = Object.keys(monthlySales).sort();
        const chartLabels = sortedMonths.map(month => {
            const [year, monthNum] = month.split('-');
            return new Date(year, monthNum - 1).toLocaleString('default', { month: 'short', year: 'numeric' });
        });
        const chartData = sortedMonths.map(month => monthlySales[month]);

        // 3. Update Chart.js instance
        if (salesChart) {
            salesChart.data.labels = chartLabels;
            salesChart.data.datasets[0].data = chartData;
            salesChart.update();
        } else if (salesChartCanvas) {
            salesChart = new Chart(salesChartCanvas, {
                type: 'bar',
                data: {
                    labels: chartLabels,
                    datasets: [{
                        label: 'Total Sales',
                        data: chartData,
                        backgroundColor: 'rgba(0, 123, 255, 0.6)',
                        borderColor: 'rgba(0, 123, 255, 1)',
                        borderWidth: 1
                    }]
                },
                options: {
                    scales: {
                        y: { beginAtZero: true, ticks: { color: 'var(--text-primary)' } },
                        x: { ticks: { color: 'var(--text-primary)' } }
                    },
                    plugins: {
                        legend: { labels: { color: 'var(--text-primary)' } }
                    }
                }
            });
        }

        // 4. Update Total Revenue display
        const totalRevenue = transactionsToDisplay.reduce((sum, t) => sum + t.total, 0);
        totalRevenueSpan.textContent = totalRevenue.toFixed(2);
    };

    /**
     * Applies filters to the transactions list and updates the UI.
     */
    const applyTransactionFilters = () => {
        const selectedMonth = filterMonthDropdown.value;
        let filteredTransactions = transactions;

        if (selectedMonth !== 'all') {
            filteredTransactions = transactions.filter(t => t.date.startsWith(selectedMonth));
        }

        // Update the table and the dashboard with the filtered data
        renderCompletedTransactions(filteredTransactions);
        updateDashboard(filteredTransactions);
    };

    /**
     * Resets the entire transaction form to its initial state.
     */
    const resetTransactionForm = () => {
        transactionDetailsForm.reset();
        addItemForm.reset();
        currentTransactionItems = [];
        renderCurrentTransaction();
        saleDateInput.value = getFormattedDate(new Date()); // Reset date to today
        itemCategoryDropdown.value = '';
        handleCategoryChange({ target: itemCategoryDropdown }); // Trigger reset of dependent dropdowns
    };

    /**
     * Handles adding an item to the current transaction.
     */
    const handleAddItem = (e) => {
        e.preventDefault();
        const name = itemCategoryDropdown.value;
        const color = itemColorDropdown.value;
        const size = itemSizeDropdown.value;
        const price = parseFloat(itemPriceInput.value);
        const quantity = parseInt(document.getElementById('item-quantity').value, 10);

        if (!name || !price || !quantity || (itemColorDropdown.disabled === false && !color) || (itemSizeDropdown.disabled === false && !size)) {
            alert('Please fill out all required item details.');
            return;
        }

        currentTransactionItems.push({ name, color, size, price, quantity });
        renderCurrentTransaction();
        addItemForm.reset();
        // After reset, re-disable the dropdowns and reset category
        itemCategoryDropdown.value = '';
        handleCategoryChange({ target: itemCategoryDropdown });
    };

    /**
     * Handles deleting an item from the current order.
     */
    const handleDeleteItemFromOrder = (e) => {
        if (!e.target.classList.contains('delete-order-item-btn')) return;
        const row = e.target.closest('tr');
        const index = parseInt(row.dataset.index, 10);
        currentTransactionItems.splice(index, 1);
        renderCurrentTransaction();
    };

    /**
     * Handles deleting a completed transaction.
     */
    const handleDeleteTransaction = (e) => {
        if (!e.target.classList.contains('delete-transaction-btn')) return;

        const row = e.target.closest('tr');
        const transactionId = parseInt(row.dataset.id, 10);

        if (confirm('Are you sure you want to delete this entire transaction? This action cannot be undone.')) {
            transactions = transactions.filter(t => t.id !== transactionId);
            saveTransactions();
            applyTransactionFilters(); // Rerender and update dashboard
        }
    };

    /**
     * Handles saving the entire transaction.
     */
    const handleSaveTransaction = () => {
        const customer = customerNameInput.value.trim();
        const date = saleDateInput.value;

        if (!customer || !date) {
            alert('Please provide a customer name and date of sale.');
            return;
        }

        if (currentTransactionItems.length === 0) {
            alert('Cannot save an empty transaction. Please add items first.');
            return;
        }

        const total = currentTransactionItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

        const newTransaction = {
            id: Date.now(), // Simple unique ID
            customer,
            date,
            items: currentTransactionItems,
            total
        };

        transactions.unshift(newTransaction); // Add to the beginning of the array
        saveTransactions();
        applyTransactionFilters(); // Rerender and update dashboard
        resetTransactionForm();
        alert('Transaction saved successfully!');
    };

    /**
     * Handles changes to the product category dropdown in the transaction form.
     */
    const handleCategoryChange = (e) => {
        const selectedOption = e.target.options[e.target.selectedIndex];
        if (!selectedOption.value) {
            // Reset and disable if the placeholder is selected
            itemPriceInput.value = '';
            populateDropdown(itemColorDropdown, [], 'Select product first');
            populateDropdown(itemSizeDropdown, [], 'Select product first');
            itemColorDropdown.disabled = true;
            itemSizeDropdown.disabled = true;
            return;
        }

        const price = selectedOption.dataset.price;
        const colors = JSON.parse(selectedOption.dataset.colors || '[]');
        const sizes = JSON.parse(selectedOption.dataset.sizes || '[]');

        // Auto-fill price
        if (price) {
            itemPriceInput.value = parseFloat(price).toFixed(2);
        }

        // Populate color and size dropdowns
        populateDropdown(itemColorDropdown, colors, 'Select a color');
        populateDropdown(itemSizeDropdown, sizes, 'Select a size');
    };

    /**
     * Opens the edit modal and populates it with product data.
     * @param {number} index The index of the product to edit.
     */
    const openEditModal = (index) => {
        const product = products[index];
        if (!product) return;

        editingProductIndex = index;

        // Populate basic fields
        document.getElementById('edit-product-name').value = product.name;
        document.getElementById('edit-product-price').value = product.price;
        document.getElementById('edit-product-suppliers').value = product.suppliers.join(', ');

        // Populate sizes
        const sizesContainer = document.getElementById('edit-product-sizes');
        const availableSizes = JSON.parse(localStorage.getItem('app_availableSizes')) || [];
        sizesContainer.innerHTML = '';
        availableSizes.forEach(size => {
            const isChecked = product.sizes.includes(size);
            const id = `edit-size-${size.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
            sizesContainer.innerHTML += `
                <div class="checkbox-item">
                    <input type="checkbox" id="${id}" name="edit-size" value="${size}" ${isChecked ? 'checked' : ''}>
                    <label for="${id}">${size}</label>
                </div>
            `;
        });

        // Populate colors
        const colorsContainer = document.getElementById('edit-product-colors');
        const availableColors = JSON.parse(localStorage.getItem('app_availableColors')) || [];
        colorsContainer.innerHTML = '';
        availableColors.forEach(color => {
            const isChecked = product.colors.includes(color);
            const id = `edit-color-${color.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
            colorsContainer.innerHTML += `
                <div class="checkbox-item">
                    <input type="checkbox" id="${id}" name="edit-color" value="${color}" ${isChecked ? 'checked' : ''}>
                    <label for="${id}">${color}</label>
                </div>
            `;
        });

        editProductModal.classList.add('visible');
    };

    /**
     * Closes the edit product modal.
     */
    const closeEditModal = () => {
        editProductModal.classList.remove('visible');
        editingProductIndex = null;
        editProductForm.reset();
    };

    /**
     * Handles the submission of the edit product form.
     */
    const handleEditFormSubmit = (e) => {
        e.preventDefault();
        if (editingProductIndex === null) return;

        const updatedProduct = {
            name: document.getElementById('edit-product-name').value.trim(),
            price: parseFloat(document.getElementById('edit-product-price').value),
            suppliers: document.getElementById('edit-product-suppliers').value.split(',').map(s => s.trim()).filter(s => s),
            sizes: Array.from(document.querySelectorAll('input[name="edit-size"]:checked')).map(cb => cb.value),
            colors: Array.from(document.querySelectorAll('input[name="edit-color"]:checked')).map(cb => cb.value),
        };

        products[editingProductIndex] = updatedProduct;
        saveProducts();
        renderProducts();
        updateProductDropdowns(); // Important to update transaction dropdown
        closeEditModal();
    };

    /**
     * Handles clicks on the product list for edit or delete actions.
     */
    const handleProductActions = (e) => {
        const target = e.target;
        const row = target.closest('tr');
        if (!row || !row.dataset.index) return;

        const index = parseInt(row.dataset.index, 10);

        if (target.classList.contains('delete-product-btn')) {
            if (confirm(`Are you sure you want to delete the product "${products[index].name}"?`)) {
                products.splice(index, 1);
                saveProducts();
                renderProducts();
                updateProductDropdowns();
            }
        } else if (target.classList.contains('edit-product-btn')) {
            openEditModal(index);
        }
    };

    // --- Event Listeners ---
    addProductForm.addEventListener('submit', handleAddProduct);
    productListBody.addEventListener('click', handleProductActions);
    addItemForm.addEventListener('submit', handleAddItem);
    currentOrderList.addEventListener('click', handleDeleteItemFromOrder);
    saveTransactionBtn.addEventListener('click', handleSaveTransaction);
    transactionsList.addEventListener('click', handleDeleteTransaction);
    itemCategoryDropdown.addEventListener('change', handleCategoryChange);
    filterMonthDropdown.addEventListener('change', applyTransactionFilters);
    clearFiltersBtn.addEventListener('click', () => {
        filterMonthDropdown.value = 'all';
        applyTransactionFilters();
    });

    if (setDateNowBtn && saleDateInput) {
        setDateNowBtn.addEventListener('click', () => {
            saleDateInput.value = getFormattedDate(new Date());
        });
    }

    // Modal Listeners
    editProductForm.addEventListener('submit', handleEditFormSubmit);
    closeEditModalBtn.addEventListener('click', closeEditModal);
    cancelEditBtn.addEventListener('click', closeEditModal);
    editProductModal.addEventListener('click', (e) => {
        if (e.target === editProductModal) { // Click on overlay to close
            closeEditModal();
        }
    });

    // --- Initial Render ---
    renderProducts();
    renderCurrentTransaction();
    applyTransactionFilters(); // Initial load of dashboard and transaction list

    // Set initial date to today for the transaction form
    saleDateInput.value = getFormattedDate(new Date());

    // Disable color/size dropdowns until a product is selected
    itemColorDropdown.disabled = true;
    itemSizeDropdown.disabled = true;
});