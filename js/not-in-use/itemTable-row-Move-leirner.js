/* ==========================================
   CONTENTdm - Responsive Related Objects

   Desktop (770px and wider):
   Show selected metadata fields in right column.

   Mobile (769px and narrower):
   Show original fields in left column.

   Original metadata rows are never moved.
========================================== */

(function () {
    'use strict';

    const BREAKPOINT = 769;

    const FIELDS = [
        '.field-relate',
        '.field-relata'
    ];

    const CONTAINER_ID = 'custom-related-metadata';

    // CSS controls visibility without moving original rows
    const style = document.createElement('style');

    style.textContent = `
        @media (min-width: 770px) {
            .ItemView-mainColumn tr.field-relate,
            .ItemView-mainColumn tr.field-relata {
                display: none;
            }
        }

        @media (max-width: 769px) {
            #${CONTAINER_ID} {
                display: none;
            }
        }

        #${CONTAINER_ID} {
            width: 100%;
            margin-top: 20px;
        }

        #${CONTAINER_ID} table {
            width: 100%;
        }
    `;

    document.head.appendChild(style);

    function updateRelatedMetadata() {

        const itemPage = document.querySelector('.row.foo');

        if (!itemPage) return;

        const mainColumn =
            itemPage.querySelector('.ItemView-mainColumn');

        const sideColumn =
            itemPage.querySelector('.ItemView-sideColumn');

        if (!mainColumn || !sideColumn) return;

        // Remove only the container created by this script
        const existing =
            sideColumn.querySelector('#' + CONTAINER_ID);

        if (existing) {
            existing.remove();
        }

        // Create separate metadata container
        const container = document.createElement('div');

        container.id = CONTAINER_ID;

        const table = document.createElement('table');

        table.className = 'ItemMetadata-table';

        const tbody = document.createElement('tbody');

        let fieldsFound = false;

        FIELDS.forEach(selector => {

            const original = mainColumn.querySelector(selector);

            if (!original) return;

            const copy = original.cloneNode(true);

            tbody.appendChild(copy);

            fieldsFound = true;

        });

        if (!fieldsFound) return;

        table.appendChild(tbody);
        container.appendChild(table);

        // Add metadata below navigation controls
        sideColumn.appendChild(container);
    }

    let updateTimer;

    function scheduleUpdate() {

        clearTimeout(updateTimer);

        updateTimer = setTimeout(
            updateRelatedMetadata,
            100
        );
    }

    // Initial page load
    scheduleUpdate();

    // CONTENTdm navigation
    document.addEventListener(
        'cdm-item-page:ready',
        scheduleUpdate
    );

    document.addEventListener(
        'cdm-item-page:update',
        scheduleUpdate
    );

})();