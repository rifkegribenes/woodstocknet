const PRESS_INITIAL_LIMIT = 3;

function sortPressItems(items) {
    // Newest first.
    return items
        .map(item => ({
            ...item,
            dateObj: new Date(`${item.date}T12:00:00`)
        }))
        .sort((a, b) => b.dateObj - a.dateObj);
}


async function loadPress() {
    // Only run on pages that have the homepage press section (e.g. not archive.html).
    if (!document.getElementById('press-cards')) {
        return;
    }

    try {
        const response = await fetch('press.json');

        if (!response.ok) {
            throw new Error(`Failed to load press: ${response.status}`);
        }

        renderPress(sortPressItems(await response.json()));

    } catch (error) {
        console.error('Unable to load press:', error);
    }
}


function renderPress(items) {
    const section = document.getElementById('press');
    const container = document.getElementById('press-cards');
    const footer = document.getElementById('press-footer');

    if (!section || !container) {
        return;
    }

    // Nothing to show yet: hide the whole section.
    if (items.length === 0) {
        section.hidden = true;
        return;
    }

    container.innerHTML = '';

    items
        .slice(0, PRESS_INITIAL_LIMIT)
        .forEach(item => container.appendChild(createPressCard(item)));

    if (items.length > PRESS_INITIAL_LIMIT && footer) {
        const link = document.createElement('a');
        link.className = 'card-btn';
        link.href = 'archive.html?type=news';
        link.textContent = 'All Press';

        footer.appendChild(link);
    }
}


function createPressCard(item) {
    const card = document.createElement('div');
    card.className = 'card';

    card.innerHTML = `
        <div
            class="card-img"
            style="
                background-image: url('${item.imageUrl}');
                background-position: ${item.imagePosition || 'center center'};
            "
            role="img"
            aria-label="${item.title}"
        ></div>

        <h3>${item.title}</h3>

        <p class="event-details">
            <strong>${item.publication}</strong> | ${formatPressDate(item.date)}
        </p>

        <p class="event-desc">${item.excerpt}</p>

        <a class="card-btn" href="${item.link}" target="_blank" rel="noopener">Read article</a>
    `;

    return card;
}


function formatPressDate(dateString) {
    const date = new Date(`${dateString}T12:00:00`);

    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}


document.addEventListener('DOMContentLoaded', loadPress);
