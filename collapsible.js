document.addEventListener('DOMContentLoaded', () => {
    const collapsibleHeaders = document.querySelectorAll('.collapsible-header');

    collapsibleHeaders.forEach(header => {
        const contentId = header.getAttribute('aria-controls');
        if (!contentId) return;

        const content = document.getElementById(contentId);
        if (!content) return;

        const icon = header.querySelector('.toggle-icon');

        // Set initial state based on the 'aria-expanded' attribute from the HTML
        if (header.getAttribute('aria-expanded') === 'true') {
            // If it starts expanded, set its max-height so it's visible and the transition works
            content.style.maxHeight = content.scrollHeight + 'px';
        } else {
            header.classList.add('collapsed');
            content.classList.add('collapsed');
            if (icon) icon.textContent = '+';
        }

        header.addEventListener('click', () => {
            header.classList.toggle('collapsed');
            content.classList.toggle('collapsed');
            const isExpanded = !header.classList.contains('collapsed');

            header.setAttribute('aria-expanded', isExpanded);
            if (icon) icon.textContent = isExpanded ? '−' : '+';

            // Set max-height to trigger the CSS transition
            content.style.maxHeight = isExpanded ? content.scrollHeight + 'px' : null;
        });

        // When the transition to open finishes, remove the inline max-height.
        // This allows the content to resize if its inner content changes (e.g., window resize).
        content.addEventListener('transitionend', () => {
            if (!content.classList.contains('collapsed')) {
                content.style.maxHeight = null;
            }
        });
    });
});