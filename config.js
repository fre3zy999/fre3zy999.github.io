// TMDB API Configuration
const TMDB_CONFIG = {
    apiKey: '049ead247170dda73dd564b28d61872c',
    accessToken: 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIwNDllYWQyNDcxNzBkZGE3M2RkNTY0YjI4ZDYxODcyYyIsIm5iZiI6MTc2ODc0NzIzNi45NDMsInN1YiI6IjY5NmNmMGU0NDA0ZjM2ZjVmOGRjYjI5NiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.JgB3dZxhgX8mxtFZHDa7BYWoRLZbpH0nmTDKS_J3hD0',
    baseUrl: 'https://api.themoviedb.org/3',
    imageBaseUrl: 'https://image.tmdb.org/t/p'
};

// Make it available globally
window.TMDB_CONFIG = TMDB_CONFIG;
