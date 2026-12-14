const PRESS_INITIAL_LIMIT = 3;

async function loadPress() {
    try {
        const response = await fetch('press.json', { cache: 'no-cache' });

        if (!response.ok) {
            throw new Error(`Failed to load press: ${response.status}`);
        }

        const items = await response.json();

        // Newest first.
        const sortedItems = items
            .map(item => ({
                ...item,
                dateObj: new Date(`${item.date}T12:00:00`)
            }))
            .sort((a, b) => b.dateObj - a.dateObj);

        renderPress(sortedItems);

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

    const remaining = items.slice(PRESS_INITIAL_LIMIT);

    if (remaining.length > 0 && footer) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'card-btn';
        button.textContent = 'All Press';

        button.addEventListener('click', () => {
            remaining.forEach(item => container.appendChild(createPressCard(item)));
            footer.remove();
        });

        footer.appendChild(button);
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
