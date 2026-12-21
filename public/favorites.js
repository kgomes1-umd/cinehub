var genreChart = null;

const noPoster = 'no-poster.svg';

function createFavoriteCard(favorite) {
    const card = document.createElement('div');
    const image = document.createElement('img');
    const info = document.createElement('div');
    const title = document.createElement('h4');
    const details = document.createElement('p');
    const note = document.createElement('p');
    const removeButton = document.createElement('button');

    card.className = 'favorite-card';
    image.src = favorite.poster_url && favorite.poster_url !== 'N/A' ? favorite.poster_url : noPoster;
    image.alt = favorite.title;
    image.onerror = function() {
        image.onerror = null;
        image.src = noPoster;
    };
    title.innerText = favorite.title;
    details.innerText = (favorite.year || '') +
        (favorite.imdb_rating ? ' | Rating: ' + favorite.imdb_rating : '');
    note.innerText = favorite.note ? '"' + favorite.note + '"' : '';
    removeButton.className = 'remove-button';
    removeButton.innerText = 'Remove';
    removeButton.onclick = async function() {
        const response = await fetch('/favorite/' + encodeURIComponent(favorite.imdb_id), {
            method: 'DELETE'
        });

        if (response.ok) {
            loadFavorites();
        } else {
            alert('Could not remove favorite');
        }
    };

    info.appendChild(title);
    info.appendChild(details);

    if (favorite.note) {
        info.appendChild(note);
    }

    info.appendChild(removeButton);

    card.appendChild(image);
    card.appendChild(info);
    return card;
}

function drawChart(genreCounts) {
    const labels = Object.keys(genreCounts);
    const values = labels.map(function(label) {
        return genreCounts[label];
    });

    if (genreChart) {
        genreChart.destroy();
    }

    genreChart = new Chart(document.getElementById('genre-chart'), {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                label: 'Genres',
                data: values,
                backgroundColor: ['teal', 'cadetblue', 'darkslategray', 'mediumpurple', 'coral', 'gold', 'lightgreen']
            }]
        }
    });
}

async function loadFavorites() {
    const list = document.getElementById('favorites-list');
    const message = document.getElementById('favorites-message');

    try {
        const response = await fetch('/favorites');

        if (!response.ok) {
            throw new Error('Request failed with status ' + response.status);
        }

        const favorites = await response.json();
        const genreCounts = {};

        list.replaceChildren();

        if (favorites.length === 0) {
            message.innerText = 'Your watchlist is empty. Search for movies on the Home page and save them.';

            if (genreChart) {
                genreChart.destroy();
                genreChart = null;
            }

            return;
        }

        message.innerText = favorites.length + ' saved title(s)';

        for (const favorite of favorites) {
            list.appendChild(createFavoriteCard(favorite));

            const genres = (favorite.genre || 'Unknown').split(',');

            for (var i = 0; i < genres.length; i++) {
                const genre = genres[i].trim();
                genreCounts[genre] = (genreCounts[genre] || 0) + 1;
            }
        }

        drawChart(genreCounts);
    } catch (error) {
        message.innerText = 'Could not load favorites: ' + error.message;
    }
}

window.onload = loadFavorites;
