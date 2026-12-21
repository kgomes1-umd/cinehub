const noPoster = 'no-poster.svg';
const favoriteIds = {};

function posterOf(movie) {
    if (!movie.Poster || movie.Poster === 'N/A') {
        return noPoster;
    }
    return movie.Poster;
}

var swiper = null;

const searchQueries = [
    'naruto',
    'spider-man',
    'batman',
    'godzilla',
    'one piece',
    'Dragon Ball',
    'scream',
    'aliens'
];

function randomQuery() {
    return searchQueries[Math.floor(Math.random() * searchQueries.length)];
}

function fillSwiper(movies) {
    const wrapper = document.getElementById('swiper-wrapper');
    const slides = [];

    for (const movie of movies) {
        const slide = document.createElement('div');

        slide.className = 'swiper-slide';
        slide.appendChild(createMovieCard(movie));
        slides.push(slide);
    }

    if (swiper) {
        swiper.removeAllSlides();
        swiper.appendSlide(slides);
        swiper.update();
    } else {
        wrapper.replaceChildren(...slides);
        swiper = new Swiper('.swiper', {
            slidesPerView: 1,
            spaceBetween: 16,
            breakpoints: {
                700: {
                    slidesPerView: 3
                }
            },
            pagination: {
                el: '.swiper-pagination'
            }
        });
    }
}

function createMovieCard(movie) {
    const card = document.createElement('div');
    const image = document.createElement('img');
    const title = document.createElement('h4');
    const year = document.createElement('p');
    const star = document.createElement('button');

    card.className = 'movie-card';
    image.src = posterOf(movie);
    image.alt = movie.Title;
    image.onerror = function() {
        image.onerror = null;
        image.src = noPoster;
    };
    title.innerText = movie.Title;
    year.innerText = movie.Year;
    star.className = 'star-button';
    star.setAttribute('data-imdb', movie.imdbID);
    star.title = 'Toggle watchlist';
    star.innerText = favoriteIds[movie.imdbID] ? '\u2605' : '\u2606';
    star.onclick = function(event) {
        event.stopPropagation();
        toggleFavorite(movie);
    };

    card.appendChild(image);
    card.appendChild(star);
    card.appendChild(title);
    card.appendChild(year);

    card.onclick = function() {
        openDetails(movie);
    };

    return card;
}

function refreshStars() {
    const stars = document.querySelectorAll('.star-button');

    for (const star of stars) {
        star.innerText = favoriteIds[star.getAttribute('data-imdb')] ? '\u2605' : '\u2606';
    }
}

async function loadFavoriteIds() {
    try {
        const response = await fetch('/favorites');

        if (!response.ok) {
            return;
        }

        const favorites = await response.json();

        for (const favorite of favorites) {
            favoriteIds[favorite.imdb_id] = true;
        }

        refreshStars();
    } catch (error) {
        console.log('Could not load favorites: ' + error.message);
    }
}

async function toggleFavorite(movie) {
    const imdbId = movie.imdbID;

    try {
        if (favoriteIds[imdbId]) {
            const response = await fetch('/favorite/' + encodeURIComponent(imdbId), {
                method: 'DELETE'
            });

            if (!response.ok) {
                throw new Error('Remove failed');
            }

            delete favoriteIds[imdbId];
        } else {
            const detailsResponse = await fetch('/movie?id=' + encodeURIComponent(imdbId));
            const details = detailsResponse.ok ? await detailsResponse.json() : movie;

            const response = await fetch('/favorite', {
                method: 'POST',
                headers: {
                    'content-type': 'application/json'
                },
                body: JSON.stringify({
                    imdb_id: imdbId,
                    title: details.Title || movie.Title,
                    year: details.Year || movie.Year,
                    poster_url: details.Poster || movie.Poster,
                    imdb_rating: details.imdbRating,
                    genre: details.Genre
                })
            });

            if (!response.ok && response.status !== 409) {
                throw new Error('Save failed');
            }

            favoriteIds[imdbId] = true;
        }

        refreshStars();
    } catch (error) {
        alert('Could not update watchlist: ' + error.message);
    }
}

async function openDetails(movie) {
    const dialog = document.getElementById('details-dialog');
    const body = document.getElementById('details-body');

    body.innerText = 'Loading...';
    dialog.showModal();

    try {
        const response = await fetch('/movie?id=' + encodeURIComponent(movie.imdbID));

        if (!response.ok) {
            throw new Error('Details request failed');
        }

        const details = await response.json();

        body.replaceChildren();

        const layout = document.createElement('div');
        const image = document.createElement('img');
        const info = document.createElement('div');
        const title = document.createElement('h3');
        const meta = document.createElement('p');
        const plot = document.createElement('p');
        const note = document.createElement('textarea');
        const saveButton = document.createElement('button');

        layout.className = 'details-layout';
        image.src = posterOf(details);
        image.alt = details.Title;
        image.onerror = function() {
            image.onerror = null;
            image.src = noPoster;
        };
        info.className = 'details-info';
        title.innerText = details.Title + ' (' + details.Year + ')';
        meta.className = 'details-meta';
        meta.innerText = details.Genre + ' | ' + details.Runtime + ' | Rating: ' + details.imdbRating;
        plot.innerText = details.Plot;
        note.placeholder = 'Why do you want to watch this? (optional)';
        saveButton.innerText = 'Save to Watchlist';

        saveButton.onclick = async function() {
            const saved = await saveFavorite(details, note.value);

            if (saved) {
                dialog.close();
            }
        };

        info.appendChild(title);
        info.appendChild(meta);
        info.appendChild(plot);
        info.appendChild(note);
        info.appendChild(saveButton);

        layout.appendChild(image);
        layout.appendChild(info);
        body.appendChild(layout);
    } catch (error) {
        body.innerText = 'Could not load details.';
    }
}

async function saveFavorite(movie, note) {
    try {
        const response = await fetch('/favorite', {
            method: 'POST',
            headers: {
                'content-type': 'application/json'
            },
            body: JSON.stringify({
                imdb_id: movie.imdbID,
                title: movie.Title,
                year: movie.Year,
                poster_url: movie.Poster,
                imdb_rating: movie.imdbRating,
                genre: movie.Genre,
                note: note
            })
        });

        const result = await response.json();

        if (response.status === 409) {
            favoriteIds[movie.imdbID] = true;
            refreshStars();
            alert('Already in your watchlist!');
            return true;
        }

        if (!response.ok) {
            throw new Error(result.message || 'Save failed');
        }

        favoriteIds[movie.imdbID] = true;
        refreshStars();
        alert('Saved to your watchlist!');
        return true;
    } catch (error) {
        alert('Could not save: ' + error.message);
        return false;
    }
}

async function showSearch(query) {
    const message = document.getElementById('search-message');
    const heading = document.getElementById('search-heading');

    heading.innerText = 'Searching for "' + query + '"';
    message.innerText = 'Loading...';

    try {
        const response = await fetch('/movies?q=' + encodeURIComponent(query));

        if (!response.ok) {
            throw new Error('Search failed');
        }

        const movies = await response.json();

        if (movies.length === 0) {
            fillSwiper([]);
            message.innerText = 'No movies found.';
            return;
        }

        message.innerText = movies.length + ' results';
        fillSwiper(movies);
    } catch (error) {
        message.innerText = 'Search failed: ' + error.message;
    }
}

document.getElementById('search-form').onsubmit = function(event) {
    event.preventDefault();
    showSearch(document.getElementById('search-input').value);
};

document.getElementById('details-close').onclick = function() {
    document.getElementById('details-dialog').close();
};

document.getElementById('details-dialog').onclick = function(event) {
    if (event.target === event.currentTarget) {
        event.currentTarget.close();
    }
};

window.onload = function() {
    showSearch(randomQuery());
    loadFavoriteIds();
};
