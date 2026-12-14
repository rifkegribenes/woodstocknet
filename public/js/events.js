const UPCOMING_LIMIT = 3;
const PAST_INITIAL_LIMIT = 6;
const RECAP_PREVIEW_CHARS = 450;

async function loadEvents() {
    try {
        const response = await fetch('events.json', { cache: 'no-cache' });

        if (!response.ok) {
            throw new Error(`Failed to load events: ${response.status}`);
        }

        const events = await response.json();

        const now = new Date();

        // Combine date + start time into a Date object.
        const datedEvents = events.map(event => ({
            ...event,
            startDate: new Date(`${event.date}T${event.startTime}:00`)
        }));

        // Upcoming: the 3 soonest events that haven't started yet.
        const upcomingEvents = datedEvents
            .filter(event => event.startDate > now)
            .sort((a, b) => a.startDate - b.startDate)
            .slice(0, UPCOMING_LIMIT);

        // Past: everything that has already started, newest first.
        const pastEvents = datedEvents
            .filter(event => event.startDate <= now)
            .sort((a, b) => b.startDate - a.startDate);

        renderEvents(upcomingEvents);
        renderPastEvents(pastEvents);

    } catch (error) {
        console.error('Unable to load events:', error);
    }
}


function renderEvents(events) {
    const container = document.getElementById('event-cards');

    if (!container) {
        return;
    }

    container.innerHTML = '';

    events.forEach(event => {
        const card = document.createElement('div');
        card.className = 'card';

        card.innerHTML = `
            <div
                class="card-img"
                style="
                    background-image: url('${event.imageUrl}');
                    background-position: ${event.imagePosition || 'center center'};
                "
                role="img"
                aria-label="${event.title}"
            ></div>

            <h3>${event.title}</h3>

            <p class="event-details">
                <strong>${formatEventDate(event.date)}, ${formatTimeRange(event.startTime, event.endTime)}</strong><br>
                ${event.location}<br>
                ${event.address}
            </p>

            <p class="event-desc">${event.description}</p>

            ${event.buttonText && event.buttonLink
                ? `<a class="card-btn" href="${event.buttonLink}">${event.buttonText}</a>`
                : ''
            }
        `;

        container.appendChild(card);
    });
}


function formatEventDate(dateString) {
    const date = new Date(`${dateString}T12:00:00`);

    return date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric'
    });
}


function formatTime(timeString) {
    const [hours, minutes] = timeString.split(':');
    const date = new Date();

    date.setHours(Number(hours), Number(minutes), 0, 0);

    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit'
    });
}


function formatTimeRange(startTime, endTime) {
    return `${formatTime(startTime)} - ${formatTime(endTime)}`;
}


/* ---------- Past events ---------- */

function renderPastEvents(events) {
    const section = document.getElementById('past-events');
    const container = document.getElementById('past-event-cards');
    const footer = document.getElementById('past-events-footer');

    if (!section || !container) {
        return;
    }

    // Nothing to show yet: hide the whole section.
    if (events.length === 0) {
        section.hidden = true;
        return;
    }

    container.innerHTML = '';

    events
        .slice(0, PAST_INITIAL_LIMIT)
        .forEach(event => container.appendChild(createPastEventCard(event)));

    const remaining = events.slice(PAST_INITIAL_LIMIT);

    if (remaining.length > 0 && footer) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'card-btn';
        button.textContent = 'All Past Events';

        button.addEventListener('click', () => {
            remaining.forEach(event => container.appendChild(createPastEventCard(event)));
            footer.remove();
        });

        footer.appendChild(button);
    }
}


function createPastEventCard(event) {
    const card = document.createElement('div');
    card.className = 'card';

    card.innerHTML = `
        <div
            class="card-img"
            style="
                background-image: url('${event.imageUrl}');
                background-position: ${event.imagePosition || 'center center'};
            "
            role="img"
            aria-label="${event.title}"
        ></div>

        <h3>${event.title} | ${formatShortDate(event.date)}</h3>
    `;

    const recap = (event.recap || '').trim();

    // No recap yet: fall back to the regular description.
    if (!recap) {
        const desc = document.createElement('p');
        desc.className = 'event-desc';
        desc.innerHTML = event.description || '';
        card.appendChild(desc);
        return card;
    }

    const { previewHtml, fullHtml, truncated } = buildRecap(recap, RECAP_PREVIEW_CHARS);

    const recapEl = document.createElement('div');
    recapEl.className = 'event-recap';
    recapEl.innerHTML = previewHtml;
    card.appendChild(recapEl);

    if (truncated) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'card-btn';
        button.textContent = 'Read more';
        button.setAttribute('aria-haspopup', 'dialog');

        button.addEventListener('click', () => {
            openRecapModal(card.querySelector('h3').textContent, fullHtml);
        });

        card.appendChild(button);
    }

    return card;
}


/*
 * Shortens an HTML string to roughly `maxChars` characters of visible text,
 * cutting at a word boundary and keeping the markup valid (tags are never
 * split, and anything after the cut is dropped). Also stops at the first
 * <img>, cutting after the last word before it.
 */
function buildRecap(html, maxChars) {
    // DOMParser gives an inert document: nothing loads or runs while we trim.
    const body = new DOMParser().parseFromString(html, 'text/html').body;
    const fullHtml = body.innerHTML;

    if (body.textContent.length <= maxChars && !body.querySelector('img')) {
        return { previewHtml: fullHtml, fullHtml, truncated: false };
    }

    let remaining = maxChars;
    let done = false;
    let lastText = null; // last text node kept, so the ellipsis can go after it

    function trim(node) {
        Array.from(node.childNodes).forEach(child => {
            if (done) {
                child.remove();
            } else if (child.nodeType === Node.TEXT_NODE) {
                const text = child.textContent;

                if (text.length <= remaining) {
                    remaining -= text.length;
                    lastText = child;
                    return;
                }

                // Cut here. If the cut would land mid-word, back up to the
                // end of the previous word.
                const head = text.slice(0, remaining);
                const cutsMidWord = !/\s/.test(text.charAt(remaining));
                const kept = cutsMidWord ? head.replace(/\s*\S*$/, '') : head;

                child.textContent = kept.trimEnd() + '…';
                done = true;
            } else if (child.nodeType === Node.ELEMENT_NODE) {
                if (child.tagName === 'IMG') {
                    // Stop at the first image: cut after the last word before it.
                    child.remove();
                    done = true;
                    if (lastText) {
                        lastText.textContent = lastText.textContent.trimEnd() + '…';
                    }
                } else {
                    trim(child);
                }
            } else {
                child.remove(); // comments etc.
            }
        });
    }

    trim(body);

    // Drop wrappers left empty by the cut (e.g. <p><img></p>).
    body.querySelectorAll('p, a, strong').forEach(el => {
        if (!el.textContent.trim() && !el.querySelector('img')) el.remove();
    });

    return { previewHtml: body.innerHTML, fullHtml, truncated: true };
}

let recapDialog = null;

function getRecapDialog() {
    if (recapDialog) {
        return recapDialog;
    }

    recapDialog = document.createElement('dialog');
    recapDialog.className = 'recap-dialog';
    recapDialog.innerHTML = `
        <div class="recap-dialog-inner">
            <button type="button" class="recap-close" aria-label="Close">&times;</button>
            <h3 class="recap-title"></h3>
            <div class="event-recap"></div>
        </div>
    `;

    // Close on the × button or a click on the backdrop (Esc is built in).
    recapDialog.addEventListener('click', event => {
        if (event.target === recapDialog || event.target.closest('.recap-close')) {
            recapDialog.close();
        }
    });

    document.body.appendChild(recapDialog);
    return recapDialog;
}


function openRecapModal(title, html) {
    const dialog = getRecapDialog();

    dialog.querySelector('.recap-title').textContent = title;
    dialog.querySelector('.event-recap').innerHTML = html;
    dialog.scrollTop = 0;

    dialog.showModal();
}


function formatShortDate(dateString) {
    const date = new Date(`${dateString}T12:00:00`);

    return date.toLocaleDateString('en-US'); // e.g. 1/1/2027
}


document.addEventListener('DOMContentLoaded', loadEvents);