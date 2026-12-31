(function () {
    'use strict';

    const COLLECTION = 'leirner';
    const FIELDS = ['relate', 'relata', 'exhibi'];

    let currentItemId = null;
    let refreshTimer = null;
    let waitTimer = null;

    function getItemId() {
        /*
         * For Compound Items, the URL contains the PARENT ID.
         * This must take priority over cdm-item-page-XXXX,
         * which may refer to the selected child.
         */
        const match = window.location.pathname.match(/\/id\/(\d+)/);

        if (match) {
            return match[1];
        }

        const page = document.querySelector('.cdm-item-page');

        if (!page) return null;

        const idClass = [...page.classList].find(function (className) {
            return /^cdm-item-page-\d+$/.test(className);
        });

        return idClass
            ? idClass.replace('cdm-item-page-', '')
            : null;
    }

    function getFieldSpan(nickname) {
        return document.querySelector(
            'tr.ItemMetadata-metadatarow.field-' +
            nickname +
            ' > td.field-value > span'
        );
    }

    function formatValue(span, originalText) {
        if (!span || !originalText) return;

        const segments = originalText.split(';');

        span.innerHTML = '';

        segments.forEach(function (segment) {
            segment = segment.trim();

            if (!segment) return;

            const artistStart = segment.lastIndexOf('<');
            const artistEnd = segment.lastIndexOf('>');
            const titleStart = segment.lastIndexOf('[');
            const titleEnd = segment.lastIndexOf(']');
            const urlStart = segment.lastIndexOf('(');
            const urlEnd = segment.lastIndexOf(')');
            const thumbStart = segment.lastIndexOf('{');
            const thumbEnd = segment.lastIndexOf('}');

            if (
                artistStart < 0 ||
                artistEnd < 0 ||
                titleStart < 0 ||
                titleEnd < 0 ||
                urlStart < 0 ||
                urlEnd < 0
            ) {
                return;
            }

            const displayArtist =
                segment.substring(artistStart + 1, artistEnd);

            const displayText =
                segment.substring(titleStart + 1, titleEnd);

            const linkTarget =
                segment.substring(urlStart + 1, urlEnd);

            const linkThumb =
                thumbStart >= 0 && thumbEnd >= 0
                    ? segment.substring(thumbStart + 1, thumbEnd)
                    : '';

            const eachLink = document.createElement('a');
            const imgBox = document.createElement('div');
            const imgElement = document.createElement('img');
            const capArtist = document.createElement('h3');
            const capText = document.createElement('h3');
            const textContainer = document.createElement('div');

            imgBox.className = 'related-img';
            capArtist.className = 'related-artist';
            capText.className = 'related-title';
            textContainer.className = 'item-related-container';

            eachLink.href = linkTarget;
            eachLink.target = '_self';

            if (linkThumb) {
                imgElement.src = linkThumb;
                imgBox.appendChild(imgElement);
                eachLink.appendChild(imgBox);
            }

            capArtist.textContent = displayArtist;
            capText.innerHTML =
                '<em>' + displayText + '<br></em>';

            textContainer.appendChild(capArtist);
            textContainer.appendChild(capText);

            eachLink.appendChild(textContainer);
            span.appendChild(eachLink);
        });
    }

    async function getRecord(itemId) {
        const url =
            'https://cdm17480.contentdm.oclc.org/digital/api/singleitem/collection/' +
            COLLECTION +
            '/id/' +
            itemId;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(
                'CONTENTdm API returned ' + response.status
            );
        }

        return await response.json();
    }

    async function refreshMetadata(itemId) {
        try {
            const record = await getRecord(itemId);

            if (getItemId() !== itemId) return;

            FIELDS.forEach(function (fieldName) {
                const fieldData = record.fields?.find(
                    field => field.key === fieldName
                );

                const span = getFieldSpan(fieldName);

                if (!span) return;

                if (fieldData && fieldData.value) {
                    formatValue(span, fieldData.value);
                } else {
                    span.innerHTML = '';
                }
            });

            document.dispatchEvent(
                new CustomEvent('leirner:metadata-refreshed', {
                    detail: {
                        itemId: itemId
                    }
                })
            );

        } catch (error) {
            console.error(
                'Leirner metadata refresh failed:',
                error
            );
        }
    }

    /*
     * Wait until CONTENTdm has actually created the metadata field.
     * This is important on initial page load AND Compound Items.
     */
    function waitForMetadata(itemId, attempts = 80) {
        clearInterval(waitTimer);

        waitTimer = setInterval(function () {
            if (getItemId() !== itemId) {
                clearInterval(waitTimer);
                return;
            }

            const fieldExists = FIELDS.some(function (fieldName) {
                return getFieldSpan(fieldName);
            });

            if (fieldExists || attempts <= 0) {
                clearInterval(waitTimer);

                if (fieldExists) {
                    refreshMetadata(itemId);
                }

                return;
            }

            attempts--;

        }, 100);
    }

    function scheduleRefresh() {
        clearTimeout(refreshTimer);

        refreshTimer = setTimeout(function () {
            const itemId = getItemId();

            if (!itemId) return;

            if (itemId === currentItemId) return;

            currentItemId = itemId;

            waitForMetadata(itemId);

        }, 100);
    }

    const pageObserver = new MutationObserver(function () {
        const itemId = getItemId();

        if (itemId && itemId !== currentItemId) {
            scheduleRefresh();
        }
    });

    function startObserver() {
        const page =
            document.querySelector('.cdm-item-page');

        if (!page) {
            setTimeout(startObserver, 200);
            return;
        }

        pageObserver.observe(page, {
            attributes: true,
            attributeFilter: ['class']
        });

        const itemId = getItemId();

        if (itemId) {
            currentItemId = itemId;
            waitForMetadata(itemId);
        }
    }

    document.addEventListener(
        'cdm-item-page:ready',
        function (e) {
            if (
                e.detail &&
                e.detail.collectionId === COLLECTION
            ) {
                currentItemId = null;
                scheduleRefresh();
            }
        }
    );

    document.addEventListener(
        'cdm-item-page:update',
        function (e) {
            if (
                e.detail &&
                e.detail.collectionId === COLLECTION
            ) {
                currentItemId = null;
                scheduleRefresh();
            }
        }
    );

    startObserver();

})();