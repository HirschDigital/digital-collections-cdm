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

    let timer = null;
    let lastItemId = null;


    /* ==========================================
       CSS
    ========================================== */

    const style = document.createElement('style');

    style.textContent = `
        @media (min-width: 770px) {
            .cdm-related-positioned
            .ItemView-mainColumn tr.field-relate,

            .cdm-related-positioned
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


    /* ==========================================
       GET CURRENT CONTENTdm ITEM
    ========================================== */

    function getItemPage() {

        return document.querySelector(
            '.cdm-item-page'
        );

    }


    function getItemId() {

        const itemPage = getItemPage();

        if (!itemPage) {
            return null;
        }

        const itemClass =
            Array.from(itemPage.classList).find(
                function (className) {

                    return (
                        className.indexOf(
                            'cdm-item-page-'
                        ) === 0 &&
                        className !==
                            'cdm-item-page'
                    );

                }
            );

        if (!itemClass) {
            return null;
        }

        return itemClass.substring(
            'cdm-item-page-'.length
        );

    }


    /* ==========================================
       REMOVE ONLY OUR COPY
    ========================================== */

    function removeCopy() {

        const existing =
            document.getElementById(
                CONTAINER_ID
            );

        if (existing) {
            existing.remove();
        }

        const itemPage = getItemPage();

        if (itemPage) {

            itemPage.classList.remove(
                'cdm-related-positioned'
            );

        }

    }


    /* ==========================================
       CHECK THAT CONTENTdm HAS FINISHED
       BUILDING THE CURRENT RECORD
    ========================================== */

    function recordIsReady(itemId) {

        if (getItemId() !== itemId) {
            return false;
        }

        const itemPage = getItemPage();

        if (!itemPage) {
            return false;
        }

        const mainColumn =
            itemPage.querySelector(
                '.ItemView-mainColumn'
            );

        const sideColumn =
            itemPage.querySelector(
                '.ItemView-sideColumn'
            );

        if (!mainColumn || !sideColumn) {
            return false;
        }

        /*
         * We deliberately do NOT require "relate".
         * Some records may have relata but not relate.
         */

        const field =
            mainColumn.querySelector(
                '.field-relate, .field-relata'
            );

        if (!field) {
            return false;
        }

        /*
         * Make sure the field has actually received
         * its CONTENTdm content.
         */
        const value =
            field.querySelector(
                'td.field-value'
            );

        if (!value) {
            return false;
        }

        return true;

    }


    /* ==========================================
       COPY CURRENT RECORD'S FIELDS
    ========================================== */

    function positionFields(itemId) {

        /*
         * Never work on a different record.
         */
        if (getItemId() !== itemId) {
            return false;
        }

        const itemPage = getItemPage();

        if (!itemPage) {
            return false;
        }

        const mainColumn =
            itemPage.querySelector(
                '.ItemView-mainColumn'
            );

        const sideColumn =
            itemPage.querySelector(
                '.ItemView-sideColumn'
            );

        if (!mainColumn || !sideColumn) {
            return false;
        }


        /*
         * Get the CURRENT fields.
         */
        const fields = [];

        FIELDS.forEach(
            function (selector) {

                const field =
                    mainColumn.querySelector(
                        selector
                    );

                if (field) {
                    fields.push(field);
                }

            }
        );


        if (fields.length === 0) {
            return false;
        }


        /*
         * Remove an old copy.
         */
        const oldCopy =
            sideColumn.querySelector(
                '#' + CONTAINER_ID
            );

        if (oldCopy) {
            oldCopy.remove();
        }


        /*
         * Build the same structure as your original
         * positioning script.
         */
        const container =
            document.createElement('div');

        container.id =
            CONTAINER_ID;


        const table =
            document.createElement('table');

        table.className =
            'ItemMetadata-table';


        const tbody =
            document.createElement('tbody');


        fields.forEach(
            function (original) {

                tbody.appendChild(
                    original.cloneNode(true)
                );

            }
        );


        table.appendChild(tbody);

        container.appendChild(table);


        /*
         * Insert into the right column.
         */
        sideColumn.appendChild(container);


        /*
         * Verify insertion.
         */
        if (
            !sideColumn.querySelector(
                '#' + CONTAINER_ID
            )
        ) {
            return false;
        }


        /*
         * Only after successful insertion do we hide
         * the original desktop fields.
         */
        itemPage.classList.add(
            'cdm-related-positioned'
        );


        return true;

    }


    /* ==========================================
       WAIT FOR THE CURRENT RECORD
    ========================================== */

    function waitForRecord(itemId) {

        let attempts = 0;

        const maxAttempts = 80;

        const interval =
            setInterval(
                function () {

                    attempts++;


                    if (
                        recordIsReady(itemId)
                    ) {

                        clearInterval(
                            interval
                        );


                        /*
                         * One extra browser frame.
                         *
                         * This is intentionally separate
                         * from the formatter. The formatter
                         * remains completely independent.
                         */
                        requestAnimationFrame(
                            function () {

                                requestAnimationFrame(
                                    function () {

                                        if (
                                            getItemId() !==
                                            itemId
                                        ) {
                                            return;
                                        }

                                        positionFields(
                                            itemId
                                        );

                                    }
                                );

                            }
                        );

                        return;
                    }


                    if (
                        attempts >=
                        maxAttempts
                    ) {

                        clearInterval(
                            interval
                        );

                    }

                },
                200
            );

    }


    /* ==========================================
       START PROCESSING
    ========================================== */

    function processCurrentRecord() {

        const itemId =
            getItemId();

        if (!itemId) {
            return;
        }


        /*
         * If this is already the processed record,
         * don't rebuild it unnecessarily.
         */
        if (
            itemId ===
            lastItemId
        ) {
            return;
        }


        lastItemId =
            itemId;


        /*
         * Remove the previous record's copy.
         */
        removeCopy();


        /*
         * Wait for THIS record.
         */
        waitForRecord(
            itemId
        );

    }


    /* ==========================================
       CONTENTdm EVENTS
    ========================================== */

    function handleItemEvent(e) {

        if (
            e.detail &&
            e.detail.collectionId &&
            e.detail.collectionId !== 'leirner'
        ) {
            return;
        }


        /*
         * A navigation event means the previous record's
         * copy is no longer valid.
         */
        lastItemId = null;

        removeCopy();


        /*
         * CONTENTdm may fire the event before the new
         * record has replaced the old DOM.
         *
         * Poll for the new item ID instead of assuming
         * a fixed delay is sufficient.
         */
        clearTimeout(timer);

        timer =
            setTimeout(
                processCurrentRecord,
                100
            );

    }


    /* ==========================================
       CONTENTdm NAVIGATION
    ========================================== */

    document.addEventListener(
        'cdm-item-page:ready',
        handleItemEvent
    );

    document.addEventListener(
        'cdm-item-page:update',
        handleItemEvent
    );


    /* ==========================================
       INITIAL PAGE
    ========================================== */

    setTimeout(
        function () {

            lastItemId = null;

            processCurrentRecord();

        },
        500
    );

})();