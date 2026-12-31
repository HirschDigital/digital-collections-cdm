(function () {
    'use strict';

    const FIELDS = [
        '.field-relate',
        '.field-relata'
    ];

    const CONTAINER_ID = 'custom-related-metadata';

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


    function getItemId() {
        const page = document.querySelector('.cdm-item-page');

        if (!page) return null;

        const idClass = [...page.classList]
            .find(function (className) {
                return /^cdm-item-page-\d+$/.test(className);
            });

        return idClass
            ? idClass.replace('cdm-item-page-', '')
            : null;
    }


    function getSourceText() {
        const source = document.querySelector(
            '.ItemView-mainColumn tr.field-relate'
        );

        if (!source) return '';

        return source.innerText.trim();
    }


    function buildRelatedMetadata() {
        const itemPage = document.querySelector('.row.foo');

        if (!itemPage) return false;

        const mainColumn =
            itemPage.querySelector('.ItemView-mainColumn');

        const sideColumn =
            itemPage.querySelector('.ItemView-sideColumn');

        if (!mainColumn || !sideColumn) return false;


        /*
         * Remove the previous right-column copy.
         */
        const existing =
            sideColumn.querySelector('#' + CONTAINER_ID);

        if (existing) {
            existing.remove();
        }


        const container = document.createElement('div');

        container.id = CONTAINER_ID;


        const table = document.createElement('table');

        table.className = 'ItemMetadata-table';


        const tbody = document.createElement('tbody');

        let fieldsFound = false;


        FIELDS.forEach(function (selector) {

            const original =
                mainColumn.querySelector(selector);

            if (!original) return;


            /*
             * Clone whatever is currently in the source column.
             */
            const copy =
                original.cloneNode(true);

            tbody.appendChild(copy);

            fieldsFound = true;

        });


        if (!fieldsFound) return false;


        table.appendChild(tbody);

        container.appendChild(table);

        sideColumn.appendChild(container);

        return true;
    }


    /*
     * Wait until CONTENTdm has replaced the source metadata.
     *
     * We deliberately do NOT rebuild immediately when
     * cdm-item-page:update fires.
     */
function waitForCurrentMetadata(expectedItemId) {

    let attempts = 0;
    const maxAttempts = 80;

    const interval = setInterval(function () {

        attempts++;

        /*
         * Make sure we are still on the same record.
         */
        const currentItemId = getItemId();

        if (currentItemId !== expectedItemId) {
            clearInterval(interval);
            return;
        }


        /*
         * Look for the CURRENT source field.
         */
        const source =
            document.querySelector(
                '.ItemView-mainColumn tr.field-relate'
            );


        if (!source) {

            /*
             * CONTENTdm may still be rebuilding the metadata.
             * Keep waiting rather than giving up.
             */
            if (attempts >= maxAttempts) {
                clearInterval(interval);
            }

            return;
        }


        const sourceText =
            source.innerText.trim();


        if (!sourceText) {

            /*
             * Field exists but CONTENTdm hasn't populated it yet.
             */
            if (attempts >= maxAttempts) {
                clearInterval(interval);
            }

            return;
        }


        /*
         * The source field now contains metadata.
         *
         * Give CONTENTdm two animation frames to finish any
         * remaining DOM work before cloning it.
         */
        clearInterval(interval);

        requestAnimationFrame(function () {

            requestAnimationFrame(function () {

                if (getItemId() !== expectedItemId) {
                    return;
                }

                buildRelatedMetadata();

            });

        });

    }, 100);
}


    /*
     * CONTENTdm begins changing records.
     *
     * Capture the NEW item ID and wait for its source
     * metadata rather than cloning immediately.
     */
    function handlePageChange() {

        const itemId = getItemId();

        if (!itemId) return;

        waitForCurrentMetadata(itemId);
    }

function scheduleUpdate() {
    clearTimeout(updateTimer);

    let attempts = 80;

    updateTimer = setInterval(function () {
        const itemPage = document.querySelector('.row.foo');

        if (!itemPage || attempts <= 0) {
            clearInterval(updateTimer);
            return;
        }

        const mainColumn =
            itemPage.querySelector('.ItemView-mainColumn');

        const sideColumn =
            itemPage.querySelector('.ItemView-sideColumn');

        if (!mainColumn || !sideColumn) {
            attempts--;
            return;
        }

        const relate =
            mainColumn.querySelector('.field-relate');

        const relata =
            mainColumn.querySelector('.field-relata');

        if (relate || relata) {
            clearInterval(updateTimer);
            updateRelatedMetadata();
            return;
        }

        attempts--;

    }, 100);
}
    document.addEventListener(
        'cdm-item-page:ready',
        handlePageChange
    );


    document.addEventListener(
        'cdm-item-page:update',
        handlePageChange
    );


    /*
     * The API formatter has finished updating the source.
     *
     * This is the preferred trigger because at this point
     * the source field is known to contain the current
     * record's metadata.
     */
    document.addEventListener(
        'leirner:metadata-refreshed',
        function (e) {

            const expectedItemId =
                e.detail && e.detail.itemId;

            if (!expectedItemId) return;

            if (getItemId() !== expectedItemId) return;


            requestAnimationFrame(function () {

                requestAnimationFrame(function () {

                    if (getItemId() === expectedItemId) {
                        buildRelatedMetadata();
                    }

                });

            });

        }
    );


    /*
     * Initial page load.
     */
    const initialItemId = getItemId();

    if (initialItemId) {
        waitForCurrentMetadata(initialItemId);
    }

})();