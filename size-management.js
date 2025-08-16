document.addEventListener('DOMContentLoaded', () => {
    // --- Constants ---
    const SIZES_STORAGE_KEY = 'app_availableSizes';

    // --- DOM Elements ---
    const addSizeBtn = document.getElementById('add-size-btn');
    const addSizeInput = document.getElementById('add-size-name');
    const sizesContainer = document.getElementById('new-product-sizes');
    const selectAllCheckbox = document.getElementById('size-all');
    const addProductForm = document.getElementById('add-product-form');

    // Guard against elements not being on the page
    if (!addSizeBtn || !addSizeInput || !sizesContainer || !selectAllCheckbox || !addProductForm) {
        console.warn('One or more size management elements not found. Feature may be disabled.');
        return;
    }

    // --- State ---
    let availableSizes = [];

    // --- Functions ---

    const saveSizes = () => {
        localStorage.setItem(SIZES_STORAGE_KEY, JSON.stringify(availableSizes));
    };

    const renderSizeChips = () => {
        // Preserve the "All Sizes" checkbox
        const allSizesChip = sizesContainer.querySelector('.checkbox-item--all');
        sizesContainer.innerHTML = '';
        if (allSizesChip) {
            sizesContainer.appendChild(allSizesChip);
        }

        availableSizes.forEach(sizeValue => {
            const checkboxItem = document.createElement('div');
            checkboxItem.className = 'checkbox-item';
            const newId = `size-${sizeValue.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

            checkboxItem.innerHTML = `
                <input type="checkbox" id="${newId}" name="size" value="${sizeValue}">
                <label for="${newId}">${sizeValue}</label>
                <button type="button" class="delete-size-btn" aria-label="Delete size ${sizeValue}">×</button>
            `;
            sizesContainer.appendChild(checkboxItem);
        });
    };

    const addNewSize = (sizeValue) => {
        if (!sizeValue || sizeValue.trim() === '') {
            alert('Please enter a valid size name.');
            return;
        }
        const normalizedSize = sizeValue.trim().toUpperCase();

        if (availableSizes.includes(normalizedSize)) {
            alert(`Size "${normalizedSize}" already exists.`);
            addSizeInput.value = '';
            return;
        }

        availableSizes.push(normalizedSize);
        saveSizes();
        renderSizeChips();
        addSizeInput.value = '';
        addSizeInput.focus();
    };

    const deleteSize = (sizeValue) => {
        availableSizes = availableSizes.filter(s => s !== sizeValue);
        saveSizes();
        renderSizeChips();
    };

    const loadSizes = () => {
        const storedSizes = localStorage.getItem(SIZES_STORAGE_KEY);
        if (storedSizes) {
            availableSizes = JSON.parse(storedSizes);
        } else {
            // First time load: read from HTML to create initial set
            availableSizes = Array.from(sizesContainer.querySelectorAll('input[name="size"]')).map(cb => cb.value);
            saveSizes(); // Save the defaults
        }
        renderSizeChips();
    };

    // --- Event Listeners ---
    addSizeBtn.addEventListener('click', () => addNewSize(addSizeInput.value));

    addSizeInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault(); // Prevent form submission
            addNewSize(addSizeInput.value);
        }
    });

    selectAllCheckbox.addEventListener('change', (e) => {
        sizesContainer.querySelectorAll('input[name="size"]').forEach(checkbox => checkbox.checked = e.target.checked);
    });

    sizesContainer.addEventListener('change', (e) => {
        if (e.target.name === 'size' && !e.target.checked) {
            selectAllCheckbox.checked = false;
        }
    });

    sizesContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-size-btn')) {
            e.preventDefault();
            const sizeItem = e.target.closest('.checkbox-item');
            const input = sizeItem ? sizeItem.querySelector('input[name="size"]') : null;
            if (input && input.value) {
                deleteSize(input.value);
            }
        }
    });

    addProductForm.addEventListener('reset', () => {
        // Use a minimal timeout to ensure this runs after the browser's native reset action.
        setTimeout(() => {
            selectAllCheckbox.checked = false;
        }, 0);
    });

    // --- Initial Load ---
    loadSizes();
});