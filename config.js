const SHUFFLE_DEFAULT = false;

// Playback comes only from the tracks listed in each .txt file (one Spotify track link per line).
// A single song can be added directly with a track link in `url`.
const SPOTIFY_LIST = [
    { title: "アニメ/Jpop", file: "playlists/anime-jpop.txt" },
    { title: "Recent Favorites", file: "playlists/recent-favorites.txt" },
    { title: "KATSEYE - Gabriela", url: "https://open.spotify.com/track/1xOqGUkyxGQRdCvGpvWKmL" }
];