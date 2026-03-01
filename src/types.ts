export type OmdbSearchItem = {
  Title: string;
  Year: string;
  imdbID: string;
  Type: string;
  Poster: string;
};

export type OmdbSearchResponse = {
  Search: OmdbSearchItem[];
  totalResults: string;
  Response: "True";
};

export type OmdbMovieDetail = {
  Title: string;
  Year: string;
  Rated: string;
  Released: string;
  Runtime: string;
  Genre: string;
  Director: string;
  Writer: string;
  Actors: string;
  Plot: string;
  Language: string;
  Country: string;
  Awards: string;
  Poster: string;
  Ratings: { Source: string; Value: string }[];
  Metascore: string;
  imdbRating: string;
  imdbVotes: string;
  imdbID: string;
  Type: string;
  DVD?: string;
  BoxOffice?: string;
  Production?: string;
  Website?: string;
};

export interface Movie {
  imdbID: string;
  title: string;
  year: number;
  poster_url: string;
  synopsis: string;
  director?: string;
  cast?: string[];
  genres?: string[];
  rating?: number;
  imdbRating?: string;
  runtime?: string;
  tagline?: string;
  release_date?: string;
}

export interface Review {
  imdbID: string;
  rating: number;
  review_text: string;
  created_at: string;
}

export interface Profile {
  id: "me";
  displayName: string;
  tagline?: string;
  avatarDataUrl?: string;
  created_at: string;
  updated_at: string;
}

export type View = "home" | "search" | "watchlist" | "watched" | "reviews" | "movie" | "profile";
