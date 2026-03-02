const moviesDatabase = [];

// Extended movie database that combines static and TMDB movies
let extendedMoviesDatabase = [...moviesDatabase];
let isTMDBLoaded = false;

// ===== TMDB Integration Functions =====
async function loadTMDBMovies() {
    if (!window.tmdbService || isTMDBLoaded) return;

    try {
        console.log('Loading movies from TMDB API...');

        // Fetch multiple categories
        const [popular, trending, topRated, nowPlaying] = await Promise.all([
            tmdbService.getPopularMovies(1),
            tmdbService.getTrendingMovies('week'),
            tmdbService.getTopRatedMovies(1),
            tmdbService.getNowPlayingMovies(1)
        ]);

        // Create a map to avoid duplicates
        const movieMap = new Map();

        // Add existing local movies to map
        moviesDatabase.forEach(movie => {
            movieMap.set(movie.id, movie);
        });

        // Process TMDB movies
        const processTMDBMovies = (movies, category) => {
            movies.forEach(movie => {
                // Use TMDB ID with a prefix to avoid conflicts
                const uniqueId = `tmdb_${movie.id}`;
                if (!movieMap.has(uniqueId)) {
                    // Mark movies with their categories
                    if (category === 'trending') movie.trending = true;
                    if (category === 'topRated') movie.topRated = true;
                    if (category === 'newRelease') movie.newRelease = true;

                    movie.id = uniqueId; // Set unique ID
                    movieMap.set(uniqueId, movie);
                }
            });
        };

        processTMDBMovies(trending.slice(0, 10), 'trending');
        processTMDBMovies(topRated.slice(0, 10), 'topRated');
        processTMDBMovies(nowPlaying.slice(0, 10), 'newRelease');
        processTMDBMovies(popular.slice(0, 10), 'popular');

        // Update extended database
        extendedMoviesDatabase = Array.from(movieMap.values());
        isTMDBLoaded = true;

        console.log(`Loaded ${extendedMoviesDatabase.length} movies (including TMDB data)`);

        // Re-render if on app page
        if (appPage.classList.contains('active')) {
            renderMovies();
            renderHero();
        }
    } catch (error) {
        console.error('Error loading TMDB movies:', error);
        // Fall back to local database
        extendedMoviesDatabase = [...moviesDatabase];
    }
}

// Enhanced search with TMDB API support
async function searchMoviesWithTMDB(query) {
    if (!query || query.trim() === '') {
        searchResults.classList.remove('active');
        searchResults.innerHTML = '';
        return;
    }

    const searchTerm = query.toLowerCase().trim();

    // Search local database first
    let results = extendedMoviesDatabase.filter(movie => {
        return movie.title.toLowerCase().includes(searchTerm) ||
            movie.cast.toLowerCase().includes(searchTerm) ||
            movie.director.toLowerCase().includes(searchTerm) ||
            movie.genre.toLowerCase().includes(searchTerm) ||
            movie.year.toString().includes(searchTerm);
    }).slice(0, 8);

    // If we have TMDB service and few local results, search TMDB too
    if (window.tmdbService && results.length < 5) {
        try {
            const tmdbResults = await tmdbService.searchMovies(query, 1);

            // Add TMDB results, avoiding duplicates
            const existingIds = new Set(results.map(m => m.id));
            tmdbResults.forEach(movie => {
                const uniqueId = `tmdb_${movie.id}`;
                movie.id = uniqueId;
                if (!existingIds.has(uniqueId) && results.length < 8) {
                    results.push(movie);
                }
            });
        } catch (error) {
            console.error('Error searching TMDB:', error);
        }
    }

    displaySearchResults(results);
}

function displaySearchResults(results) {
    if (results.length === 0) {
        searchResults.innerHTML = '<div class="search-no-results">No movies found</div>';
        searchResults.classList.add('active');
        return;
    }

    searchResults.innerHTML = results.map(movie => `
        <div class="search-result-item" data-movie-id="${movie.id}">
            <img src="${movie.poster}" alt="${movie.title}">
            <div class="search-result-info">
                <h4>${movie.title}</h4>
                <p>${movie.year} • ${movie.genre} • ⭐ ${Number(movie.rating).toFixed(1)}</p>
            </div>
        </div>
    `).join('');

    searchResults.classList.add('active');

    // Add click event to each result
    document.querySelectorAll('.search-result-item').forEach(item => {
        item.addEventListener('click', async () => {
            const movieId = item.dataset.movieId;
            searchResults.classList.remove('active');
            searchInput.value = '';

            // If it's a TMDB movie without full details, fetch them
            if (movieId.startsWith('tmdb_')) {
                const movie = extendedMoviesDatabase.find(m => m.id == movieId);
                if (movie && (movie.cast === 'Loading...' || movie.duration === 'N/A')) {
                    const tmdbId = movieId.replace('tmdb_', '');
                    const detailedMovie = await tmdbService.getMovieDetails(tmdbId);
                    if (detailedMovie) {
                        detailedMovie.id = movieId;
                        // Update in extended database
                        const index = extendedMoviesDatabase.findIndex(m => m.id == movieId);
                        if (index !== -1) {
                            extendedMoviesDatabase[index] = detailedMovie;
                        }
                    }
                }
            }

            openMovieModal(movieId);
        });
    });
}

// Update the movie database reference
function getActiveMovieDatabase() {
    return extendedMoviesDatabase;
}


// ===== SHA-256 Hash Function =====
async function hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
}

// ===== Storage Functions =====
function getUsers() {
    return JSON.parse(localStorage.getItem('cinevault_users') || '[]');
}

function saveUsers(users) {
    localStorage.setItem('cinevault_users', JSON.stringify(users));
}

function getCurrentUser() {
    return JSON.parse(localStorage.getItem('cinevault_currentUser') || 'null');
}

function setCurrentUser(user) {
    localStorage.setItem('cinevault_currentUser', JSON.stringify(user));
}

function getReviews() {
    return JSON.parse(localStorage.getItem('cinevault_reviews') || '[]');
}

function saveReviews(reviews) {
    localStorage.setItem('cinevault_reviews', JSON.stringify(reviews));
}

// ===== DOM Elements =====
const loginPage = document.getElementById('login-page');
const registerPage = document.getElementById('register-page');
const appPage = document.getElementById('app-page');

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginError = document.getElementById('login-error');
const registerError = document.getElementById('register-error');

const showRegisterLink = document.getElementById('show-register');
const showLoginLink = document.getElementById('show-login');

const logoutBtn = document.getElementById('logout-btn');
const userGreeting = document.getElementById('user-greeting');

const navLinks = document.querySelectorAll('.nav-link');
const appSections = document.querySelectorAll('.app-section');

const movieModal = document.getElementById('movie-modal');
const closeModalBtn = document.getElementById('close-modal');

const genreFilter = document.getElementById('genre-filter');
const reviewForm = document.getElementById('review-form');
const starInput = document.getElementById('star-input');

const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');

let currentMovieId = null;
let selectedRating = 0;

// ===== Search Functionality =====
function searchMovies(query) {
    // Use enhanced TMDB search
    searchMoviesWithTMDB(query);
}

// Search input listener
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        searchMovies(e.target.value);
    });

    // Close search results when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.nav-search')) {
            searchResults.classList.remove('active');
        }
    });

    // Prevent search results from closing when clicking inside search area
    searchResults.addEventListener('click', (e) => {
        e.stopPropagation();
    });
}

// ===== Page Navigation =====
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
}

function showSection(sectionId) {
    appSections.forEach(section => section.classList.remove('active'));
    document.getElementById(`${sectionId}-section`).classList.add('active');

    navLinks.forEach(link => {
        link.classList.toggle('active', link.dataset.page === sectionId);
    });
}

// ===== Authentication =====
showRegisterLink.addEventListener('click', (e) => {
    e.preventDefault();
    showPage('register-page');
});

showLoginLink.addEventListener('click', (e) => {
    e.preventDefault();
    showPage('login-page');
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    loginError.textContent = '';

    const users = getUsers();
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());

    if (!user) {
        loginError.textContent = 'User not found';
        return;
    }

    const hashedPassword = await hashPassword(password);

    if (user.password !== hashedPassword) {
        loginError.textContent = 'Incorrect password';
        return;
    }

    setCurrentUser({ username: user.username, email: user.email });
    showApp();
});

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('register-username').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const confirm = document.getElementById('register-confirm').value;

    registerError.textContent = '';

    if (password !== confirm) {
        registerError.textContent = 'Passwords do not match';
        return;
    }

    if (password.length < 6) {
        registerError.textContent = 'Password must be at least 6 characters';
        return;
    }

    const users = getUsers();

    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
        registerError.textContent = 'Username already exists';
        return;
    }

    const hashedPassword = await hashPassword(password);

    users.push({
        username,
        email,
        password: hashedPassword
    });

    saveUsers(users);

    // Show success and redirect to login
    registerError.style.color = 'var(--success)';
    registerError.textContent = 'Account created successfully!';

    setTimeout(() => {
        registerError.style.color = '';
        registerError.textContent = '';
        showPage('login-page');
        document.getElementById('login-username').value = username;
    }, 1500);
});

logoutBtn.addEventListener('click', () => {
    setCurrentUser(null);
    showPage('login-page');
    loginForm.reset();
});

// ===== App Initialization =====
function showApp() {
    const user = getCurrentUser();
    if (!user) return;

    userGreeting.textContent = `Hello, ${user.username}`;
    showPage('app-page');
    initializeApp();
}

function initializeApp() {
    renderHero();
    renderMovies();
    renderUserReviews();
}

// ===== Hero Section =====
function renderHero() {
    const db = getActiveMovieDatabase();
    if (!db || db.length === 0) return;
    const featuredMovie = db.find(m => m.featured) || db.filter(m => m.trending)[0] || db[0];

    const hero = document.querySelector('.hero');
    hero.style.backgroundImage = `url(${featuredMovie.backdrop})`;

    document.getElementById('hero-title').textContent = featuredMovie.title;
    document.getElementById('hero-year').textContent = featuredMovie.year;
    document.getElementById('hero-rating').innerHTML = `★ ${featuredMovie.rating}`;
    document.getElementById('hero-genre').textContent = featuredMovie.genre;
    document.getElementById('hero-description').textContent = featuredMovie.description;

    document.getElementById('hero-view-btn').onclick = () => openMovieModal(featuredMovie.id);
}

// ===== Movie Rendering =====
function createMovieCard(movie) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.innerHTML = `
        <div class="movie-poster">
            <img src="${movie.poster}" alt="${movie.title}">
            <div class="movie-rating-badge">
                <span class="star">★</span>
                <span>${movie.rating}</span>
            </div>
        </div>
        <div class="movie-card-info">
            <h3>${movie.title}</h3>
            <p>${movie.year} • ${movie.genre}</p>
        </div>
    `;
    card.addEventListener('click', () => openMovieModal(movie.id));
    return card;
}

function renderMovies() {
    const db = getActiveMovieDatabase();

    // Trending
    const trendingContainer = document.getElementById('trending-movies');
    trendingContainer.innerHTML = '';
    db.filter(m => m.trending).forEach(movie => {
        trendingContainer.appendChild(createMovieCard(movie));
    });

    // Top Rated
    const topRatedContainer = document.getElementById('top-rated-movies');
    topRatedContainer.innerHTML = '';
    db.filter(m => m.topRated).sort((a, b) => b.rating - a.rating).forEach(movie => {
        topRatedContainer.appendChild(createMovieCard(movie));
    });

    // New Releases
    const newReleasesContainer = document.getElementById('new-releases');
    newReleasesContainer.innerHTML = '';
    db.filter(m => m.newRelease).forEach(movie => {
        newReleasesContainer.appendChild(createMovieCard(movie));
    });

    // All Movies
    renderAllMovies();
}

function renderAllMovies(genre = 'all') {
    const container = document.getElementById('all-movies');
    container.innerHTML = '';

    const db = getActiveMovieDatabase();
    let movies = [...db];
    if (genre !== 'all') {
        movies = movies.filter(m => m.genre === genre);
    }

    movies.forEach(movie => {
        container.appendChild(createMovieCard(movie));
    });
}

genreFilter.addEventListener('change', (e) => {
    renderAllMovies(e.target.value);
});

// ===== Navigation =====
navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        showSection(link.dataset.page);
    });
});

// ===== Movie Modal =====
async function openMovieModal(movieId) {
    const db = getActiveMovieDatabase();
    let movie = db.find(m => m.id == movieId);
    if (!movie) return;

    // If it's a TMDB movie and needs full details, fetch them
    if (typeof movieId === 'string' && movieId.startsWith('tmdb_') && (movie.cast === 'Loading...' || movie.duration === 'N/A')) {
        const tmdbId = movieId.replace('tmdb_', '');
        const detailedMovie = await tmdbService.getMovieDetails(tmdbId);
        if (detailedMovie) {
            detailedMovie.id = movieId;
            // Preserve category flags
            detailedMovie.trending = movie.trending;
            detailedMovie.topRated = movie.topRated;
            detailedMovie.newRelease = movie.newRelease;
            detailedMovie.featured = movie.featured;
            // Update in extended database
            const index = extendedMoviesDatabase.findIndex(m => m.id == movieId);
            if (index !== -1) {
                extendedMoviesDatabase[index] = detailedMovie;
            }
            movie = detailedMovie;
        }
    }

    currentMovieId = movieId;

    document.getElementById('modal-poster').src = movie.poster;
    document.getElementById('modal-poster').alt = movie.title;
    document.getElementById('modal-title').textContent = movie.title;
    document.getElementById('modal-year').textContent = movie.year;
    document.getElementById('modal-duration').textContent = movie.duration;
    document.getElementById('modal-genre').textContent = movie.genre;
    document.getElementById('modal-rating').textContent = movie.rating.toFixed(1);
    document.getElementById('modal-votes').textContent = `(${movie.votes.toLocaleString()} votes)`;
    document.getElementById('modal-description').textContent = movie.description;
    document.getElementById('modal-cast').textContent = movie.cast;
    document.getElementById('modal-director').textContent = movie.director;

    // Render stars
    const starsContainer = document.getElementById('modal-stars');
    starsContainer.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
        const star = document.createElement('span');
        star.className = `star ${i <= Math.round(movie.rating / 2) ? '' : 'empty'}`;
        star.textContent = '★';
        starsContainer.appendChild(star);
    }

    renderMovieReviews(movieId);
    resetStarInput();

    movieModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    movieModal.classList.remove('active');
    document.body.style.overflow = '';
    currentMovieId = null;
}

closeModalBtn.addEventListener('click', closeModal);

movieModal.addEventListener('click', (e) => {
    if (e.target === movieModal) {
        closeModal();
    }
});

// ===== Star Rating Input =====
const stars = starInput.querySelectorAll('.star');

stars.forEach(star => {
    star.addEventListener('click', () => {
        selectedRating = parseInt(star.dataset.value);
        updateStarDisplay();
    });

    star.addEventListener('mouseenter', () => {
        const value = parseInt(star.dataset.value);
        stars.forEach((s, i) => {
            s.classList.toggle('active', i < value);
        });
    });
});

starInput.addEventListener('mouseleave', () => {
    updateStarDisplay();
});

function updateStarDisplay() {
    stars.forEach((s, i) => {
        s.classList.toggle('active', i < selectedRating);
    });
}

function resetStarInput() {
    selectedRating = 0;
    updateStarDisplay();
    document.getElementById('review-text').value = '';
}

// ===== Reviews =====
reviewForm.addEventListener('submit', (e) => {
    e.preventDefault();

    if (selectedRating === 0) {
        alert('Please select a rating');
        return;
    }

    const reviewText = document.getElementById('review-text').value.trim();
    if (!reviewText) return;

    const user = getCurrentUser();
    const reviews = getReviews();

    const newReview = {
        id: Date.now(),
        movieId: currentMovieId,
        username: user.username,
        rating: selectedRating,
        text: reviewText,
        date: new Date().toISOString()
    };

    reviews.push(newReview);
    saveReviews(reviews);

    renderMovieReviews(currentMovieId);
    renderUserReviews();
    resetStarInput();
});

function renderMovieReviews(movieId) {
    const container = document.getElementById('movie-reviews');
    const reviews = getReviews().filter(r => r.movieId == movieId);

    if (reviews.length === 0) {
        container.innerHTML = '<p class="empty-state">No reviews yet. Be the first to review!</p>';
        return;
    }

    container.innerHTML = reviews.map(review => `
        <div class="review-card">
            <div class="review-header">
                <div class="review-author">
                    <div class="review-avatar">${review.username.charAt(0).toUpperCase()}</div>
                    <div class="review-author-info">
                        <h4>${review.username}</h4>
                        <span>${formatDate(review.date)}</span>
                    </div>
                </div>
                <div class="review-rating">
                    ${Array(5).fill().map((_, i) =>
        `<span class="star ${i < review.rating ? '' : 'empty'}">★</span>`
    ).join('')}
                </div>
            </div>
            <p class="review-content">${review.text}</p>
        </div>
    `).join('');
}

function renderUserReviews() {
    const container = document.getElementById('user-reviews');
    const user = getCurrentUser();
    if (!user) return;

    const reviews = getReviews().filter(r => r.username === user.username);

    if (reviews.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>You haven't written any reviews yet.</p>
                <p>Browse movies and share your thoughts!</p>
            </div>
        `;
        return;
    }

    const db = getActiveMovieDatabase();
    container.innerHTML = reviews.map(review => {
        const movie = db.find(m => m.id == review.movieId);
        if (!movie) return '';

        return `
            <div class="review-card">
                <div class="review-movie-poster">
                    <img src="${movie.poster}" alt="${movie.title}">
                </div>
                <div class="review-movie-info">
                    <h3>${movie.title}</h3>
                    <div class="review-rating">
                        ${Array(5).fill().map((_, i) =>
            `<span class="star ${i < review.rating ? '' : 'empty'}">★</span>`
        ).join('')}
                    </div>
                    <p class="review-content">${review.text}</p>
                    <span class="review-date">${formatDate(review.date)}</span>
                </div>
            </div>
        `;
    }).join('');
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

// ===== Keyboard Navigation =====
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && movieModal.classList.contains('active')) {
        closeModal();
    }
});

// ===== Initialize on Load =====
document.addEventListener('DOMContentLoaded', () => {
    const user = getCurrentUser();
    if (user) {
        showApp();
        // Load TMDB movies after showing app
        loadTMDBMovies();
    } else {
        showPage('login-page');
    }
});
