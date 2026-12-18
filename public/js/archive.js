async function fetchJson(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Failed to load ${url}: ${response.status}`);
    }

    return response.json();
}

// Each archive type: heading, how to get the full sorted list, and how to build a card.
// (splitEvents / createPastEventCard live in events.js; sortPressItems / createPressCard in press.js.)
const ARCHIVES = {
    events: {
        title: 'Events Archive',
        load: async () => splitEvents(await fetchJson('events.json')).pastEvents,
        createCard: createPastEventCard
    },
    news: {
        title: 'News Archive',
        load: async () => sortPressItems(await fetchJson('press.json')),
        createCard: createPressCard
    }
};


async function loadArchive() {
    const heading = document.getElementById('archive-heading');
    const container = document.getElementById('archive-cards');

    if (!heading || !container) {
        return;
    }

    // archive.html?type=events  or  archive.html?type=news  (defaults to events)
    const type = new URLSearchParams(window.location.search).get('type');
    const archive = ARCHIVES[type] || ARCHIVES.events;

    heading.textContent = archive.title;
    document.title = `${archive.title} | Woodstock NET`;

    try {
        const items = await archive.load();

        if (items.length === 0) {
            container.innerHTML = '<p>Nothing here yet.</p>';
            return;
        }

        items.forEach(item => container.appendChild(archive.createCard(item)));

    } catch (error) {
        console.error('Unable to load archive:', error);
        container.innerHTML = '<p>Sorry, we couldn\'t load this page. Please try again later.</p>';
    }
}


document.addEventListener('DOMContentLoaded', loadArchive);