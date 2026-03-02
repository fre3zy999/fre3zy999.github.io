// TMDB API Service
class TMDBService {
    constructor() {
        this.apiKey = TMDB_CONFIG.apiKey;
        this.accessToken = TMDB_CONFIG.accessToken;
        this.baseUrl = TMDB_CONFIG.baseUrl;
        this.imageBaseUrl = TMDB_CONFIG.imageBaseUrl;
    }

    // Get request headers
    getHeaders() {
        return {
            'Content-Type': 'application/json;charset=utf-8'
        };
    }

    // Fetch popular movies
    async getPopularMovies(page = 1) {
        try {
            const response = await fetch(
                `${this.baseUrl}/movie/popular?page=${page}&language=en-US&api_key=${this.apiKey}`,
                { headers: this.getHeaders() }
            );
            const data = await response.json();
            return data.results.map(movie => this.transformMovie(movie));
        } catch (error) {
            console.error('Error fetching popular movies:', error);
            return [];
        }
    }

    // Fetch trending movies
    async getTrendingMovies(timeWindow = 'week') {
        try {
            const response = await fetch(
                `${this.baseUrl}/trending/movie/${timeWindow}?language=en-US&api_key=${this.apiKey}`,
                { headers: this.getHeaders() }
            );
            const data = await response.json();
            return data.results.map(movie => this.transformMovie(movie));
        } catch (error) {
            console.error('Error fetching trending movies:', error);
            return [];
        }
    }

    // Fetch top rated movies
    async getTopRatedMovies(page = 1) {
        try {
            const response = await fetch(
                `${this.baseUrl}/movie/top_rated?page=${page}&language=en-US&api_key=${this.apiKey}`,
                { headers: this.getHeaders() }
            );
            const data = await response.json();
            return data.results.map(movie => this.transformMovie(movie));
        } catch (error) {
            console.error('Error fetching top rated movies:', error);
            return [];
        }
    }

    // Fetch now playing movies (new releases)
    async getNowPlayingMovies(page = 1) {
        try {
            const response = await fetch(
                `${this.baseUrl}/movie/now_playing?page=${page}&language=en-US&api_key=${this.apiKey}`,
                { headers: this.getHeaders() }
            );
            const data = await response.json();
            return data.results.map(movie => this.transformMovie(movie));
        } catch (error) {
            console.error('Error fetching now playing movies:', error);
            return [];
        }
    }

    // Search for movies
    async searchMovies(query, page = 1) {
        try {
            const response = await fetch(
                `${this.baseUrl}/search/movie?query=${encodeURIComponent(query)}&page=${page}&language=en-US&api_key=${this.apiKey}`,
                { headers: this.getHeaders() }
            );
            const data = await response.json();
            return data.results.map(movie => this.transformMovie(movie));
        } catch (error) {
            console.error('Error searching movies:', error);
            return [];
        }
    }

    // Get movie details including credits
    async getMovieDetails(movieId) {
        try {
            const [movieResponse, creditsResponse] = await Promise.all([
                fetch(`${this.baseUrl}/movie/${movieId}?language=en-US&api_key=${this.apiKey}`, {
                    headers: this.getHeaders()
                }),
                fetch(`${this.baseUrl}/movie/${movieId}/credits?language=en-US&api_key=${this.apiKey}`, {
                    headers: this.getHeaders()
                })
            ]);

            const movie = await movieResponse.json();
            const credits = await creditsResponse.json();

            return this.transformMovieDetails(movie, credits);
        } catch (error) {
            console.error('Error fetching movie details:', error);
            return null;
        }
    }

    // Discover movies by genre
    async discoverByGenre(genreId, page = 1) {
        try {
            const response = await fetch(
                `${this.baseUrl}/discover/movie?with_genres=${genreId}&page=${page}&language=en-US&sort_by=popularity.desc&api_key=${this.apiKey}`,
                { headers: this.getHeaders() }
            );
            const data = await response.json();
            return data.results.map(movie => this.transformMovie(movie));
        } catch (error) {
            console.error('Error discovering movies:', error);
            return [];
        }
    }

    // Get all genres
    async getGenres() {
        try {
            const response = await fetch(
                `${this.baseUrl}/genre/movie/list?language=en-US&api_key=${this.apiKey}`,
                { headers: this.getHeaders() }
            );
            const data = await response.json();
            return data.genres;
        } catch (error) {
            console.error('Error fetching genres:', error);
            return [];
        }
    }

    // Transform TMDB movie data to app format
    transformMovie(tmdbMovie) {
        const genre = this.getGenreName(tmdbMovie.genre_ids?.[0] || 28); // Default to Action

        return {
            id: tmdbMovie.id,
            tmdbId: tmdbMovie.id, // Keep TMDB ID for reference
            title: tmdbMovie.title,
            year: tmdbMovie.release_date ? new Date(tmdbMovie.release_date).getFullYear() : 'N/A',
            genre: genre,
            duration: 'N/A', // Will be fetched from detailed view
            rating: tmdbMovie.vote_average ? Number(tmdbMovie.vote_average.toFixed(1)) : 0,
            votes: tmdbMovie.vote_count || 0,
            description: tmdbMovie.overview || 'No description available.',
            cast: 'Loading...', // Will be fetched from detailed view
            director: 'Loading...', // Will be fetched from detailed view
            poster: tmdbMovie.poster_path
                ? `${this.imageBaseUrl}/w500${tmdbMovie.poster_path}`
                : 'https://via.placeholder.com/400x600?text=No+Poster',
            backdrop: tmdbMovie.backdrop_path
                ? `${this.imageBaseUrl}/original${tmdbMovie.backdrop_path}`
                : 'https://via.placeholder.com/1920x1080?text=No+Image',
            featured: false,
            trending: false,
            topRated: false,
            newRelease: false
        };
    }

    // Transform detailed movie data
    transformMovieDetails(movie, credits) {
        const director = credits.crew?.find(person => person.job === 'Director');
        const topCast = credits.cast?.slice(0, 4).map(actor => actor.name).join(', ');
        const genre = movie.genres?.[0]?.name || 'Unknown';

        return {
            id: movie.id,
            tmdbId: movie.id,
            title: movie.title,
            year: movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A',
            genre: genre,
            duration: movie.runtime ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m` : 'N/A',
            rating: movie.vote_average ? Number(movie.vote_average.toFixed(1)) : 0,
            votes: movie.vote_count || 0,
            description: movie.overview || 'No description available.',
            cast: topCast || 'Cast information not available',
            director: director?.name || 'Director information not available',
            poster: movie.poster_path
                ? `${this.imageBaseUrl}/w500${movie.poster_path}`
                : 'https://via.placeholder.com/400x600?text=No+Poster',
            backdrop: movie.backdrop_path
                ? `${this.imageBaseUrl}/original${movie.backdrop_path}`
                : 'https://via.placeholder.com/1920x1080?text=No+Image',
            featured: false,
            trending: false,
            topRated: false,
            newRelease: false
        };
    }

    // Simple genre mapping (commonly used genres)
    getGenreName(genreId) {
        const genreMap = {
            28: 'Action',
            12: 'Action',
            16: 'Animation',
            35: 'Comedy',
            80: 'Thriller',
            99: 'Documentary',
            18: 'Drama',
            10751: 'Family',
            14: 'Fantasy',
            36: 'Drama',
            27: 'Horror',
            10402: 'Music',
            9648: 'Thriller',
            10749: 'Romance',
            878: 'Sci-Fi',
            10770: 'TV Movie',
            53: 'Thriller',
            10752: 'War',
            37: 'Western'
        };
        return genreMap[genreId] || 'Drama';
    }

    // Get poster URL
    getPosterUrl(path, size = 'w500') {
        if (!path) return 'https://via.placeholder.com/400x600?text=No+Poster';
        return `${this.imageBaseUrl}/${size}${path}`;
    }

    // Get backdrop URL
    getBackdropUrl(path, size = 'original') {
        if (!path) return 'https://via.placeholder.com/1920x1080?text=No+Image';
        return `${this.imageBaseUrl}/${size}${path}`;
    }
}

// Create a global instance
// Create a global instance
const tmdbService = new TMDBService();
window.tmdbService = tmdbService;
