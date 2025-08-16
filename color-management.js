document.addEventListener('DOMContentLoaded', () => {
    // --- Constants ---
    const COLORS_STORAGE_KEY = 'app_availableColors';

    // --- DOM Elements ---
    const addColorBtn = document.getElementById('add-color-btn');
    const addColorInput = document.getElementById('add-color-name');
    const colorsContainer = document.getElementById('new-product-colors');
    const selectAllCheckbox = document.getElementById('color-all');
    const addProductForm = document.getElementById('add-product-form');

    if (!addColorBtn || !addColorInput || !colorsContainer || !selectAllCheckbox || !addProductForm) {
        console.warn('One or more color management elements not found. Feature may be disabled.');
        return;
    }

    // --- State ---
    let availableColors = [];

    // --- Functions ---

    const saveColors = () => {
        localStorage.setItem(COLORS_STORAGE_KEY, JSON.stringify(availableColors));
    };

    const renderColorChips = () => {
        const allColorsChip = colorsContainer.querySelector('.checkbox-item--all');
        colorsContainer.innerHTML = '';
        if (allColorsChip) {
            colorsContainer.appendChild(allColorsChip);
        }

        availableColors.forEach(colorValue => {
            const checkboxItem = document.createElement('div');
            checkboxItem.className = 'checkbox-item';
            const newId = `color-${colorValue.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

            checkboxItem.innerHTML = `
                <input type="checkbox" id="${newId}" name="color" value="${colorValue}">
                <label for="${newId}">${colorValue}</label>
                <button type="button" class="delete-color-btn" aria-label="Delete color ${colorValue}">×</button>
            `;
            colorsContainer.appendChild(checkboxItem);
        });
    };

    const addNewColor = (colorValue) => {
        if (!colorValue || colorValue.trim() === '') {
            alert('Please enter a valid color name.');
            return;
        }
        const normalizedColor = colorValue.trim();

        const lowerCaseColors = availableColors.map(c => c.toLowerCase());
        if (lowerCaseColors.includes(normalizedColor.toLowerCase())) {
            alert(`Color "${normalizedColor}" already exists.`);
            addColorInput.value = '';
            return;
        }

        availableColors.push(normalizedColor);
        saveColors();
        renderColorChips();
        addColorInput.value = '';
        addColorInput.focus();
    };

    const deleteColor = (colorValue) => {
        availableColors = availableColors.filter(c => c !== colorValue);
        saveColors();
        renderColorChips();
    };

    const loadColors = () => {
        const storedColors = localStorage.getItem(COLORS_STORAGE_KEY);
        if (storedColors) {
            availableColors = JSON.parse(storedColors);
        } else {
            availableColors = Array.from(colorsContainer.querySelectorAll('input[name="color"]')).map(cb => cb.value);
            saveColors();
        }
        renderColorChips();
    };

    // --- Event Listeners ---
    addColorBtn.addEventListener('click', () => addNewColor(addColorInput.value));

    addColorInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addNewColor(addColorInput.value);
        }
    });

    selectAllCheckbox.addEventListener('change', (e) => {
        colorsContainer.querySelectorAll('input[name="color"]').forEach(checkbox => checkbox.checked = e.target.checked);
    });

    // Uncheck "Select All" if any individual color is unchecked
    colorsContainer.addEventListener('change', (e) => {
        if (e.target.name === 'color' && !e.target.checked) {
            selectAllCheckbox.checked = false;
        }
    });

    // Listener for deleting colors via event delegation
    colorsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-color-btn')) {
            e.preventDefault();
            const colorItem = e.target.closest('.checkbox-item');
            const input = colorItem ? colorItem.querySelector('input[name="color"]') : null;
            if (input && input.value) {
                deleteColor(input.value);
            }
        }
    });

    // Listen for the form's reset event to also uncheck the "Select All" box.
    addProductForm.addEventListener('reset', () => {
        setTimeout(() => {
            selectAllCheckbox.checked = false;
        }, 0);
    });

    // --- Initial Load ---
    loadColors();
});