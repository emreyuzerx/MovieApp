import React, { useState, useEffect } from 'react';
import { Search, Bookmark, CheckCircle, Star, TrendingUp, Clock, User, ChevronLeft, ChevronRight, RefreshCcw, Heart, Edit2, Check, Trash2, Camera } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BarChart, Bar, XAxis, Tooltip as RechartsTooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { ActivityCalendar } from 'react-activity-calendar';
import { format, subDays } from 'date-fns';
import { searchMovies, getMovieById } from './services/omdbService';
import { STORES, getAllItems, putItem, deleteItem, getProfile, saveProfile } from './services/dbService';
import { Movie, Review, View, Profile } from './types';

const getTrendingMovies = async (): Promise<Movie[]> => {
  try {
    // Attempt to dynamically scrape IMDB Top 10 Popular list through Vite Proxy
    const res = await fetch("/api/imdb/chart/moviemeter/");
    if (res.ok) {
      const html = await res.text();
      const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/);
      if (match) {
        const data = JSON.parse(match[1]);
        const edges = data.props.pageProps.pageData.chartTitles.edges;
        if (edges && edges.length > 0) {
          return edges.slice(0, 50).map((e: any) => {
            const node = e.node;
            return {
              imdbID: node.id,
              title: node.titleText?.text || "Unknown",
              year: node.releaseYear?.year || 0,
              poster_url: node.primaryImage?.url || "https://via.placeholder.com/400x600?text=No+Poster",
              synopsis: "Click to see more details...",
              genres: node.titleGenres ? node.titleGenres.genres.map((g: any) => g.genre.text) : [],
              imdbRating: node.ratingsSummary?.aggregateRating?.toString() || "0"
            };
          });
        }
      }
    }
  } catch (e) {
    console.warn("IMDB active proxy fetch failed. Check if local proxy is active. Falling back to OMDB.");
  }

  // Graceful fallback to OMDb static search if proxy unavailable or failed
  try {
    const res: any = await searchMovies("Batman");
    if (res && res.Search) {
      return res.Search.slice(0, 50).map((omdb: any) => ({
        imdbID: omdb.imdbID,
        title: omdb.Title,
        year: parseInt(omdb.Year) || 0,
        poster_url: omdb.Poster !== "N/A" ? omdb.Poster : "https://via.placeholder.com/400x600?text=No+Poster",
        synopsis: "Click to see more details...",
        genres: [omdb.Type]
      }));
    }
  } catch (e) {
    console.error("Failed fetching fallback trending", e);
  }
  return [];
};
import Cropper from 'react-easy-crop';

const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });

async function getCroppedImg(
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number }
): Promise<string> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return '';
  }

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return canvas.toDataURL('image/jpeg');
}

// --- Components ---

const Navbar: React.FC<{ currentView: View, setView: (v: View) => void }> = ({ currentView, setView }) => {
  const navItems: { id: View; icon: any; label: string }[] = [
    { id: 'home', icon: TrendingUp, label: 'Trending' },
    { id: 'search', icon: Search, label: 'Search' },
    { id: 'watchlist', icon: Bookmark, label: 'Watchlist' },
    { id: 'watched', icon: CheckCircle, label: 'Watched' },
    { id: 'reviews', icon: Star, label: 'Reviews' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 glass sm:top-0 sm:bottom-auto sm:h-screen sm:w-20 sm:flex-col flex items-center justify-around p-4 sm:justify-start sm:gap-8">
      <div className="hidden sm:block mb-8 mt-4">
        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
          <span className="text-black font-bold text-xl">C</span>
        </div>
      </div>
      {navItems.map((item) => (
        <button
          key={item.id}
          onClick={() => setView(item.id)}
          className={`flex flex-col items-center gap-1 transition-colors ${currentView === item.id ? 'text-white' : 'text-white/40 hover:text-white/70'
            }`}
        >
          <item.icon size={24} />
          <span className="text-[10px] uppercase tracking-widest font-medium sm:hidden">{item.label}</span>
        </button>
      ))}
    </nav>
  );
};

const MovieCard: React.FC<{ movie: Movie, onClick: () => void, isWatched?: boolean, inWatchlist?: boolean, isFavorite?: boolean, onToggleFavorite?: (e: React.MouseEvent) => void }> = ({ movie, onClick, isWatched, inWatchlist, isFavorite, onToggleFavorite }) => {
  const [imgSrc, setImgSrc] = useState(movie.poster_url);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.05 }}
      onClick={onClick}
      className="relative aspect-[2/3] rounded-lg overflow-hidden cursor-pointer group"
    >
      <img
        src={imgSrc}
        alt={movie.title}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        referrerPolicy="no-referrer"
        onError={(e) => {
          (e.target as HTMLImageElement).src = `https://placehold.co/400x600/1a1a1a/ffffff?text=${encodeURIComponent(movie.title || 'Movie')}`;
        }}
      />
      {isWatched && (
        <div className="absolute top-0 left-0 right-0 py-2 bg-green-500/90 backdrop-blur-md flex items-center justify-center gap-2 z-10 shadow-lg border-b border-green-400">
          <CheckCircle size={14} className="text-white" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-white">Watched</span>
        </div>
      )}
      {!isWatched && inWatchlist && (
        <div className="absolute top-2 right-2 bg-blue-500 text-white p-1 rounded-full shadow-lg z-10" title="In Watchlist">
          <Bookmark size={12} fill="white" />
        </div>
      )}
      {onToggleFavorite && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(e);
          }}
          className="absolute top-2 left-2 p-2 rounded-full hover:bg-black/20 transition-colors z-20 backdrop-blur-sm"
          title={isFavorite ? "Remove from Favorites" : "Add to Favorites"}
        >
          <Heart size={16} className={isFavorite ? "text-red-500" : "text-white/70"} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
        <h3 className="font-bold text-sm leading-tight">{movie.title}</h3>
        <p className="text-xs text-white/60">{movie.year}</p>
      </div>
    </motion.div>
  );
};

const MovieDetails = ({ movie, onBack, onAction, watchlist, onWatchlistAdd, onWatchlistRemove, onWatchedAdd, onWatchedRemove, onReviewAdd, onReviewRemove, favorites, onToggleFavorite, watched, reviews }: { movie: Movie, onBack: () => void, onAction: () => void, watchlist: Movie[], onWatchlistAdd: (m: Movie) => void, onWatchlistRemove: (id: string) => void, onWatchedAdd: (m: Movie) => void, onWatchedRemove: (id: string) => void, onReviewAdd: (movieId: string, rating: number, reviewText: string) => void, onReviewRemove: (id: string) => void, favorites: Movie[], onToggleFavorite: (m: Movie) => void, watched: Movie[], reviews: Review[] }) => {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [inWatchlist, setInWatchlist] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isWatched, setIsWatched] = useState(false);
  const [existingReview, setExistingReview] = useState<Review | null>(null);
  const [imgSrc, setImgSrc] = useState(movie.poster_url);

  useEffect(() => {
    setImgSrc(movie.poster_url);
  }, [movie.poster_url]);

  useEffect(() => {
    setInWatchlist(watchlist.some((m) => m.imdbID === movie.imdbID));
    setIsFavorite(favorites.some((m) => m.imdbID === movie.imdbID));
    setIsWatched(watched.some((m) => m.imdbID === movie.imdbID));

    const userReview = reviews.find(r => r.imdbID === movie.imdbID);
    if (userReview) {
      setExistingReview(userReview);
      setRating(userReview.rating || 0);
      setReview(userReview.review_text || "");
    } else {
      setExistingReview(null);
      setRating(0);
      setReview("");
    }
  }, [movie.imdbID, watchlist, favorites, watched, reviews]);

  const hasChanges = existingReview ? (rating !== (existingReview.rating || 0) || review !== existingReview.review_text) : (rating > 0 || review.length > 0);

  const handleLog = () => {
    if (rating > 0 || review) {
      // The parent handleReviewAdd now takes (movieId, rating, text) natively.
      onReviewAdd(movie.imdbID, rating, review);
    } else if (existingReview) {
      onReviewRemove(movie.imdbID);
    }

    if (!isWatched) {
      onWatchedAdd(movie);
    }

    onAction();
    onBack();
  };

  const handleRemoveWatched = () => {
    onWatchedRemove(movie.imdbID);
    onReviewRemove(movie.imdbID);
    setIsWatched(false);
    setRating(0);
    setReview("");
    onAction();
  };

  const toggleWatchlist = () => {
    if (inWatchlist) {
      onWatchlistRemove(movie.imdbID);
      setInWatchlist(false);
    } else {
      onWatchlistAdd(movie);
      setInWatchlist(true);
    }
    onAction();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-[#050505] pb-24"
    >
      <div className="relative h-[50vh] w-full overflow-hidden">
        <img
          src={imgSrc}
          className="w-full h-full object-cover blur-2xl opacity-30 scale-110"
          referrerPolicy="no-referrer"
          onError={(e) => {
            (e.target as HTMLImageElement).src = `https://placehold.co/400x600/1a1a1a/ffffff?text=${encodeURIComponent(movie.title || 'Movie')}`;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#050505]" />
        <button
          onClick={onBack}
          className="absolute top-8 left-8 p-2 glass rounded-full hover:bg-white/10 transition-colors"
        >
          <ChevronLeft size={24} />
        </button>
      </div>

      <div className="max-w-5xl mx-auto px-8 -mt-40 relative z-10 flex flex-col md:flex-row gap-12">
        <div className="w-64 shrink-0 shadow-2xl rounded-xl overflow-hidden">
          <img
            src={imgSrc}
            alt={movie.title}
            className="w-full"
            referrerPolicy="no-referrer"
            onError={() => setImgSrc(`https://picsum.photos/seed/${movie.title}/400/600`)}
          />
        </div>

        <div className="flex-1">
          {movie.tagline && (
            <p className="text-white/40 uppercase tracking-[0.3em] text-[10px] font-bold mb-4 italic">
              "{movie.tagline}"
            </p>
          )}
          <h1 className="text-6xl font-display font-bold mb-2 tracking-tight">{movie.title}</h1>
          <div className="flex items-center gap-4 text-white/50 mb-8 uppercase tracking-widest text-[10px] font-semibold">
            <span>{movie.year}</span>
            {movie.runtime && (
              <>
                <span>•</span>
                <span>{movie.runtime}</span>
              </>
            )}
            <span>•</span>
            <span>{movie.director || 'Unknown Director'}</span>
          </div>

          <p className="text-lg text-white/70 leading-relaxed mb-12 max-w-2xl font-light">
            {movie.synopsis}
          </p>

          {existingReview && (
            <div className="mb-8 p-6 bg-green-500/10 border border-green-500/20 rounded-2xl">
              <div className="flex justify-between items-start mb-4">
                <span className="text-xs uppercase tracking-widest text-green-500 font-bold flex items-center gap-2">
                  <CheckCircle size={14} /> You watched this
                </span>
                <span className="text-[10px] text-white/40 font-bold tracking-widest">{new Date(existingReview.created_at).toLocaleDateString()}</span>
              </div>
              <div className="flex gap-1 mb-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={14} fill={i < (existingReview.rating || 0) ? "currentColor" : "none"} className={i < (existingReview.rating || 0) ? "text-green-500" : "text-white/20"} />
                ))}
              </div>
              {existingReview.review_text && (
                <p className="text-sm text-white/80 italic">"{existingReview.review_text}"</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="glass p-8 rounded-2xl relative">
              {isWatched && (
                <button
                  onClick={handleRemoveWatched}
                  className="absolute top-6 right-6 text-white/20 hover:text-red-500 transition-colors"
                  title="Remove from history"
                >
                  <Trash2 size={18} />
                </button>
              )}
              <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-white/40 mb-6">Log this film</h3>
              <div className="flex gap-2 mb-6">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    onClick={() => setRating(s)}
                    className={`transition-colors ${rating >= s ? 'text-yellow-400' : 'text-white/10'}`}
                  >
                    <Star size={32} fill={rating >= s ? "currentColor" : "none"} />
                  </button>
                ))}
              </div>
              <textarea
                placeholder={existingReview ? "Update review..." : "Write a review..."}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm focus:outline-none focus:ring-1 focus:ring-white/20 mb-4 h-32 resize-none"
                value={review}
                onChange={(e) => setReview(e.target.value)}
              />
              <div className="flex gap-4">
                <button
                  onClick={handleLog}
                  className={`flex-1 font-bold py-3 rounded-xl transition-colors ${isWatched ? (hasChanges ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50 hover:bg-blue-500/30' : 'bg-green-500/20 text-green-500 border border-green-500/50 hover:bg-green-500/30') : 'bg-white text-black border border-white hover:bg-white/90'}`}
                >
                  {isWatched ? (hasChanges ? 'Update Review' : 'Watched ✓') : 'Log Film'}
                </button>
                <button
                  onClick={toggleWatchlist}
                  className={`p-3 rounded-xl border border-white/10 transition-colors ${inWatchlist ? 'bg-white/20' : 'hover:bg-white/5'}`}
                >
                  <Bookmark size={24} fill={inWatchlist ? "white" : "none"} />
                </button>
                <button
                  onClick={() => {
                    onToggleFavorite(movie);
                    setIsFavorite(!isFavorite);
                    onAction();
                  }}
                  className={`p-3 rounded-xl border border-white/10 transition-colors ${isFavorite ? 'bg-white/20' : 'hover:bg-white/5'}`}
                  title={isFavorite ? "Remove from Favorites" : "Add to Favorites"}
                >
                  <Heart size={24} className={isFavorite ? "text-red-500" : "text-white"} fill={isFavorite ? "currentColor" : "none"} />
                </button>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-white/40 mb-4">Cast</h3>
                <div className="flex flex-wrap gap-2">
                  {movie.cast?.map(c => (
                    <span key={c} className="px-3 py-1 bg-white/5 rounded-full text-xs text-white/70">{c}</span>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-white/40 mb-4">Genres</h3>
                <div className="flex flex-wrap gap-2">
                  {movie.genres?.map(g => (
                    <span key={g} className="px-3 py-1 bg-white/5 rounded-full text-xs text-white/70">{g}</span>
                  ))}
                </div>
              </div>
              {movie.release_date && (
                <div>
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-white/40 mb-4">Release Date</h3>
                  <p className="text-sm text-white/70">{movie.release_date}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// --- Main App ---

export default function App() {
  const [view, setView] = useState<View>("home");
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [trending, setTrending] = useState<Movie[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [genreFilter, setGenreFilter] = useState("All");
  const [searchYear, setSearchYear] = useState("All");
  const [searchRating, setSearchRating] = useState("All");
  const [searchResults, setSearchResults] = useState<Movie[]>([]);
  const [watchlist, setWatchlist] = useState<Movie[]>([]);
  const [watched, setWatched] = useState<Movie[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [favorites, setFavorites] = useState<Movie[]>([]);
  const [listFilterGenre, setListFilterGenre] = useState("All");
  const [reviewSort, setReviewSort] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");
  const [loading, setLoading] = useState(false);

  // Profile State
  const [profileName, setProfileName] = useState("Your Profile");
  const [profileDescription, setProfileDescription] = useState("Film Enthusiast");
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Cropper State
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

  // ===================== HYDRATE (MOVIES + PROFILE) =====================
  useEffect(() => {
    const hydrate = async () => {
      try {
        // ---- MOVIE STORES ----
        const d_watchlist = await getAllItems<Movie>(STORES.WATCHLIST);
        const d_watched = await getAllItems<Movie>(STORES.WATCHED);
        const d_favorites = await getAllItems<Movie>(STORES.FAVORITES);
        const d_reviews = await getAllItems<Review>(STORES.REVIEWS);

        setWatchlist(d_watchlist);
        setWatched(d_watched);
        setFavorites(d_favorites);
        setReviews(d_reviews);

        // ---- PROFILE STORE ----
        const profile = await getProfile();

        if (profile) {
          setProfileName(profile.displayName ?? "Your Profile");
          setProfileDescription(profile.tagline ?? "Film Enthusiast");
          setProfilePhoto(profile.avatarDataUrl ?? null);
        } else {
          const now = new Date().toISOString();
          await saveProfile({
            id: "me",
            displayName: "Your Profile",
            tagline: "Film Enthusiast",
            avatarDataUrl: undefined,
            created_at: now,
            updated_at: now,
          });
        }
      } catch (err) {
        console.error("Failed to hydrate from IndexedDB", err);
      }
    };

    hydrate();
  }, []);


  // ===================== PROFILE SAVE =====================
  const saveProfileChanges = async () => {
    try {
      const existing = await getProfile();
      const now = new Date().toISOString();

      await saveProfile({
        id: "me",
        displayName: profileName,
        tagline: profileDescription,
        avatarDataUrl: profilePhoto ?? undefined,
        created_at: existing?.created_at ?? now,
        updated_at: now,
      });

      setIsEditingProfile(false);
    } catch (err) {
      console.error("Profile save failed", err);
    }
  };


  // ===================== PHOTO UPLOAD =====================
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
        setCropModalOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };


  // ===================== PHOTO CROP CONFIRM (DB SAVE INCLUDED) =====================
  const confirmCrop = async () => {
    if (uploadedImage && croppedAreaPixels) {
      try {
        const croppedImage = await getCroppedImg(uploadedImage, croppedAreaPixels);
        setProfilePhoto(croppedImage);

        const existing = await getProfile();
        const now = new Date().toISOString();

        await saveProfile({
          id: "me",
          displayName: existing?.displayName ?? profileName,
          tagline: existing?.tagline ?? profileDescription,
          avatarDataUrl: croppedImage,
          created_at: existing?.created_at ?? now,
          updated_at: now,
        });

      } catch (e) {
        console.error(e);
      }
    }

    setCropModalOpen(false);
  };

  // Calculate Recommendations based on ratings, watchlist, and favorites
  const recommendedMovies = React.useMemo(() => {
    // If user has not interacted, we can't build a profile
    if (watched.length === 0 && watchlist.length === 0 && favorites.length === 0) return [];

    const genreScores: Record<string, number> = {};

    const addScore = (movie: Movie | undefined, points: number) => {
      if (!movie || !movie.genres) return;
      movie.genres.forEach(g => {
        genreScores[g] = (genreScores[g] || 0) + points;
      });
    };

    // 1. İzleme listesi (Watchlist) : +1 Puan
    watchlist.forEach(m => addScore(m, 1));

    // 2. Beğenilenler (Favorites) : +3 Puan
    favorites.forEach(m => addScore(m, 3));

    // 3. Puanlamalar (Reviews/Ratings)
    watched.forEach(m => {
      const review = reviews.find(r => r.imdbID === m.imdbID);
      if (review && review.rating) {
        if (review.rating >= 4) addScore(m, 3); // Yüksek Puan: +3 Puan
        else if (review.rating === 3) addScore(m, 1); // Ortalama Puan: +1 Puan
        else if (review.rating <= 2) addScore(m, -2); // Düşük Puan: -2 Puan (Sevmediği türleri düşürür)
      } else {
        // İzlenmiş ama puanlanmamış
        addScore(m, 1);
      }
    });

    const knownIds = new Set([
      ...watched.map(m => m.imdbID),
      ...watchlist.map(m => m.imdbID),
      ...favorites.map(m => m.imdbID)
    ]);

    // Olası filmleri (trending) tür puanlarına göre sırala
    const scoredRecommendations = trending
      .filter(m => !knownIds.has(m.imdbID)) // Listelerde zaten varsa önerme
      .map(m => {
        const score = m.genres?.reduce((acc, g) => acc + (genreScores[g] || 0), 0) || 0;
        return { movie: m, score };
      })
      .filter(item => item.score > 0) // Sadece skoru pozitif olanları yani cidden beğenebileceği filmleri tut
      .sort((a, b) => b.score - a.score)
      .map(item => item.movie);

    return scoredRecommendations.slice(0, 5); // En çok eşleşen ilk 5 filmi döndür
  }, [watched, watchlist, favorites, reviews, trending]);

  useEffect(() => {
    fetchTrending();
  }, []);

  useEffect(() => {
    setListFilterGenre("All");
  }, [view]);

  const fetchTrending = async () => {
    setLoading(true);
    const data = await getTrendingMovies();
    setTrending(data);
    setLoading(false);
  };

  // Initialization / DB Hydration
  useEffect(() => {
    const hydrate = async () => {
      try {
        const d_watchlist = await getAllItems<Movie>(STORES.WATCHLIST);
        const d_watched = await getAllItems<Movie>(STORES.WATCHED);
        const d_favorites = await getAllItems<Movie>(STORES.FAVORITES);
        const d_reviews = await getAllItems<Review>(STORES.REVIEWS);

        setWatchlist(d_watchlist);
        setWatched(d_watched);
        setFavorites(d_favorites);
        setReviews(d_reviews);
      } catch (err) {
        console.error("Failed to hydrate from IndexedDB", err);
      }
    };
    hydrate();
  }, []);

  const handleWatchlistAdd = async (movie: Movie) => {
    setWatchlist(prev => prev.find(m => m.imdbID === movie.imdbID) ? prev : [...prev, movie]);
    await putItem(STORES.WATCHLIST, movie);
  };

  const handleWatchlistRemove = async (movieId: string) => {
    setWatchlist(prev => prev.filter(m => m.imdbID !== movieId));
    await deleteItem(STORES.WATCHLIST, movieId);
  };

  const handleWatchedAdd = async (movie: Movie) => {
    setWatched(prev => prev.find(m => m.imdbID === movie.imdbID) ? prev : [...prev, movie]);
    await putItem(STORES.WATCHED, movie);
  };

  const handleWatchedRemove = async (movieId: string) => {
    setWatched(prev => prev.filter(m => m.imdbID !== movieId));
    await deleteItem(STORES.WATCHED, movieId);
  };

  const toggleFavorite = async (movie: Movie) => {
    const isFav = favorites.find(m => m.imdbID === movie.imdbID);
    if (isFav) {
      setFavorites(prev => prev.filter(m => m.imdbID !== movie.imdbID));
      await deleteItem(STORES.FAVORITES, movie.imdbID);
    } else {
      setFavorites(prev => [...prev, movie]);
      await putItem(STORES.FAVORITES, movie);
    }
  };

  const handleReviewAdd = async (movieId: string, rating: number, reviewText: string) => {
    const newReview: Review = {
      imdbID: movieId,
      rating,
      review_text: reviewText,
      created_at: new Date().toISOString()
    };
    setReviews(prev => {
      const filtered = prev.filter(r => r.imdbID !== movieId);
      return [...filtered, newReview];
    });
    await putItem(STORES.REVIEWS, newReview);
  };

  const handleReviewRemove = async (movieId: string) => {
    setReviews(prev => prev.filter(r => r.imdbID !== movieId));
    await deleteItem(STORES.REVIEWS, movieId);
  };

  const forceUpdate = () => {
    // Functional state updates fix the closure issues, no need to force update watched array!
  };

  useEffect(() => {
    if (view !== "search") return;

    const delayDebounceFn = setTimeout(async () => {
      // If no query, filter the IMDB trending dataset natively and return early
      if (!searchQuery.trim()) {
        let staticFiltered = [...trending];
        if (genreFilter !== "All") {
          staticFiltered = staticFiltered.filter(m => m.genres?.some(g => g.toLowerCase() === genreFilter.toLowerCase()));
        }
        if (searchYear !== "All") {
          if (searchYear.includes("+")) {
            const threshold = parseInt(searchYear.replace("+", ""));
            staticFiltered = staticFiltered.filter(m => m.year >= threshold);
          } else if (searchYear.includes("-")) {
            const [start, end] = searchYear.split("-").map(d => parseInt(d));
            staticFiltered = staticFiltered.filter(m => m.year >= start && m.year <= end);
          }
        }
        if (searchRating !== "All") {
          const ratingLimit = parseFloat(searchRating.replace("+", ""));
          staticFiltered = staticFiltered.filter(m => parseFloat(m.imdbRating || "0") >= ratingLimit);
        }
        setSearchResults(staticFiltered);
        return;
      }

      setLoading(true);
      try {
        let allResults: any[] = [];

        // Fast Parallel Deep Search
        const res1: any = await searchMovies(searchQuery, 1);

        if (res1 && res1.Search) {
          const totalRes = parseInt(res1.totalResults) || 0;
          allResults = [...res1.Search];

          // Max 5 pages total. Page 1 is already fetched.
          const totalPagesNeeded = Math.min(5, Math.ceil(totalRes / 10));

          if (totalPagesNeeded > 1) {
            const promises = [];
            for (let p = 2; p <= totalPagesNeeded; p++) {
              promises.push(searchMovies(searchQuery, p).catch(() => null));
            }
            const subsequentRes = await Promise.all(promises);
            for (const r of subsequentRes) {
              if (r && r.Search) {
                allResults = [...allResults, ...r.Search];
              }
            }
          }
        }

        // Ensure no duplicates exist from the pagination overlapping
        const uniqueResults = allResults.filter((v, i, a) => a.findIndex(v2 => (v2.imdbID === v.imdbID)) === i);

        if (uniqueResults.length > 0) {
          let mapped: Movie[] = uniqueResults.map((omdb: any) => ({
            imdbID: omdb.imdbID,
            title: omdb.Title,
            year: parseInt(omdb.Year) || 0,
            poster_url: omdb.Poster !== "N/A" ? omdb.Poster : `https://placehold.co/400x600/1a1a1a/ffffff?text=${encodeURIComponent(omdb.Title)}`,
            synopsis: "Click to view details...",
            genres: [omdb.Type] // Default fallback Genre from type
          }));

          // Direct Year Filtering without deep fetch
          if (searchYear !== "All") {
            if (searchYear.includes("+")) {
              const threshold = parseInt(searchYear.replace("+", ""));
              mapped = mapped.filter(m => m.year >= threshold);
            } else if (searchYear.includes("-")) {
              const [start, end] = searchYear.split("-").map(d => parseInt(d));
              mapped = mapped.filter(m => m.year >= start && m.year <= end);
            }
          }

          // If a genre or rating filter is active, we MUST deep fetch to accurately target those hidden data attributes
          if (genreFilter !== "All" || searchRating !== "All") {
            // To prevent API rate limit spam, only deep fetch the top 20 results for accurate genre filtering
            const topResultsToFilter = mapped.slice(0, 20);
            const detailedPromises = topResultsToFilter.map((omdb: any) => getMovieById(omdb.imdbID).catch(() => null));
            const details = await Promise.all(detailedPromises);

            mapped = topResultsToFilter.map((omdb: any, i) => {
              const det = details[i];
              return {
                ...omdb,
                synopsis: det?.Plot || "Click to view details...",
                genres: det?.Genre ? det.Genre.split(',').map((g: string) => g.trim().toLowerCase()) : omdb.genres,
                imdbRating: det?.imdbRating || "0"
              };
            });
            // Filter based on the freshly populated detailed genres
            if (genreFilter !== "All") {
              mapped = mapped.filter(m => m.genres?.some(g => g === genreFilter.toLowerCase() || g.includes(genreFilter.toLowerCase())));
            }
            if (searchRating !== "All") {
              const ratingLimit = parseFloat(searchRating.replace("+", ""));
              mapped = mapped.filter(m => parseFloat(m.imdbRating || "0") >= ratingLimit);
            }
          }
          setSearchResults(mapped);
        } else {
          setSearchResults([]);
        }
      } catch (err) {
        console.error(err);
        setSearchResults([]);
      }
      setLoading(false);
    }, 800);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, genreFilter, searchYear, searchRating, view, trending]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const handleMovieSelect = async (m: Movie) => {
    setLoading(true);
    try {
      const detailed = await getMovieById(m.imdbID);
      setSelectedMovie({
        ...m,
        runtime: detailed.Runtime !== "N/A" ? detailed.Runtime : undefined,
        director: detailed.Director !== "N/A" ? detailed.Director : undefined,
        cast: detailed.Actors !== "N/A" ? detailed.Actors.split(', ') : undefined,
        synopsis: detailed.Plot !== "N/A" ? detailed.Plot : "No plot available.",
        genres: detailed.Genre !== "N/A" ? detailed.Genre.split(', ') : m.genres,
        rating: detailed.imdbRating !== "N/A" ? parseFloat(detailed.imdbRating) : undefined,
        release_date: detailed.Released !== "N/A" ? detailed.Released : undefined,
      });
    } catch (err) {
      console.error("Failed to fetch movie details", err);
      // Fallback to presenting the shallow data instead of crashing
      setSelectedMovie(m);
    }
    setLoading(false);
  };

  const renderContent = () => {
    if (selectedMovie) {
      return (
        <MovieDetails
          movie={selectedMovie}
          onBack={() => setSelectedMovie(null)}
          onAction={forceUpdate}
          watchlist={watchlist}
          onWatchlistAdd={handleWatchlistAdd}
          onWatchlistRemove={handleWatchlistRemove}
          onWatchedAdd={handleWatchedAdd}
          onWatchedRemove={handleWatchedRemove}
          onReviewAdd={handleReviewAdd}
          onReviewRemove={handleReviewRemove}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          watched={watched}
          reviews={reviews}
        />
      );
    }

    switch (view) {
      case "home":
        return (
          <div className="max-w-7xl mx-auto px-8 pt-12">
            <header className="mb-12">
              <h1 className="text-xs uppercase tracking-[0.4em] font-bold text-white/40 mb-4">Trending Now</h1>
              <h2 className="text-5xl font-display font-bold">Popular Films</h2>
            </header>
            <div className="flex gap-6 overflow-x-auto pb-12 snap-x hide-scrollbar mb-8">
              {trending.length > 0 ? trending.slice(0, 10).map((m, index) => (
                <div key={`trending-${m.imdbID}`} className="min-w-[180px] max-w-[240px] w-[55vw] shrink-0 snap-start flex flex-col gap-4">
                  <div className="flex items-end gap-3 px-2">
                    <span className="text-5xl font-display font-black leading-none text-transparent bg-clip-text bg-gradient-to-t from-white/20 to-white/80">
                      {index + 1}
                    </span>
                    <div className="h-[2px] bg-white/10 flex-1 mb-2"></div>
                  </div>
                  <MovieCard
                    movie={m}
                    onClick={() => handleMovieSelect(m)}
                    isWatched={watched.some(w => w.imdbID === m.imdbID)}
                    inWatchlist={watchlist.some(w => w.imdbID === m.imdbID)}
                    isFavorite={favorites.some(f => f.imdbID === m.imdbID)}
                    onToggleFavorite={(e) => { e.stopPropagation(); toggleFavorite(m); }}
                  />
                </div>
              )) : (
                <div className="w-full text-center py-20 bg-white/5 border border-white/10 rounded-3xl mx-4 mb-8 flex flex-col items-center">
                  <TrendingUp className="text-white/20 mb-4" size={48} />
                  <h3 className="text-xl font-bold mb-2">No Trending Films</h3>
                  <p className="text-white/40 max-w-sm text-sm">We couldn't load the popular films. Try searching for something specific in the Search tab!</p>
                </div>
              )}
            </div>

            {watchlist.length > 0 && (
              <>
                <header className="mb-8 mt-16">
                  <h1 className="text-xs uppercase tracking-[0.4em] font-bold text-white/40 mb-2">Saved for Later</h1>
                  <h2 className="text-4xl font-display font-bold">Your Watchlist</h2>
                </header>
                <div className="flex gap-6 overflow-x-auto pb-8 snap-x hide-scrollbar">
                  {watchlist.slice(0, 5).map(m => (
                    <div key={`home-wl-${m.imdbID}`} className="min-w-[160px] max-w-[200px] w-[40vw] shrink-0 snap-start">
                      <MovieCard
                        movie={m}
                        onClick={() => handleMovieSelect(m)}
                        isWatched={watched.some(w => w.imdbID === m.imdbID)}
                        inWatchlist={true}
                        isFavorite={favorites.some(f => f.imdbID === m.imdbID)}
                        onToggleFavorite={(e) => { e.stopPropagation(); toggleFavorite(m); }}
                      />
                    </div>
                  ))}
                  {watchlist.length > 5 && (
                    <div className="shrink-0 snap-start flex items-center justify-center px-4">
                      <button
                        onClick={() => setView('watchlist')}
                        className="flex flex-col items-center justify-center gap-4 group transition-all cursor-pointer"
                      >
                        <div className="w-16 h-16 rounded-full border border-white/20 flex items-center justify-center group-hover:border-white/50 group-hover:bg-white/5 group-hover:scale-110 transition-all">
                          <ChevronRight size={28} className="text-white/70 group-hover:text-white" />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50 group-hover:text-white transition-colors">More</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {watched.length > 0 && (
              <>
                <header className="mb-8 mt-8">
                  <h1 className="text-xs uppercase tracking-[0.4em] font-bold text-white/40 mb-2">History</h1>
                  <h2 className="text-4xl font-display font-bold">Recently Watched</h2>
                </header>
                <div className="flex gap-6 overflow-x-auto pb-8 snap-x hide-scrollbar">
                  {watched.slice(0, 5).map(m => (
                    <div key={`home-wtd-${m.imdbID}`} className="min-w-[160px] max-w-[200px] w-[40vw] shrink-0 snap-start">
                      <MovieCard
                        movie={m}
                        onClick={() => handleMovieSelect(m)}
                        isWatched={true}
                        inWatchlist={watchlist.some(w => w.imdbID === m.imdbID)}
                        isFavorite={favorites.some(f => f.imdbID === m.imdbID)}
                        onToggleFavorite={(e) => { e.stopPropagation(); toggleFavorite(m); }}
                      />
                    </div>
                  ))}
                  {watched.length > 5 && (
                    <div className="shrink-0 snap-start flex items-center justify-center px-4">
                      <button
                        onClick={() => setView('watched')}
                        className="flex flex-col items-center justify-center gap-4 group transition-all cursor-pointer"
                      >
                        <div className="w-16 h-16 rounded-full border border-white/20 flex items-center justify-center group-hover:border-white/50 group-hover:bg-white/5 group-hover:scale-110 transition-all">
                          <ChevronRight size={28} className="text-white/70 group-hover:text-white" />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50 group-hover:text-white transition-colors">More</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {recommendedMovies.length > 0 && (
              <div className="mt-16 border-t border-white/10 pt-16">
                <header className="mb-12">
                  <h1 className="text-xs uppercase tracking-[0.4em] font-bold text-yellow-400/90 mb-4 flex items-center gap-2"><Star size={14} className="text-yellow-400" /> Because You Watched</h1>
                  <h2 className="text-5xl font-display font-bold">Things You'll Like</h2>
                </header>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                  {recommendedMovies.map(m => (
                    <MovieCard
                      key={`rec-${m.imdbID}`}
                      movie={m}
                      onClick={() => handleMovieSelect(m)}
                      isFavorite={favorites.some(f => f.imdbID === m.imdbID)}
                      onToggleFavorite={(e) => { e.stopPropagation(); toggleFavorite(m); }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      case "search": {
        const popularGenres = ["All", "Action", "Drama", "Animation", "Sci-Fi", "Comedy", "Thriller", "Horror", "Romance", "Adventure", "Crime", "Mystery", "Family", "Fantasy", "Documentary"];

        return (
          <div className="max-w-7xl mx-auto px-8 pt-12">
            <header className="mb-12">
              <div>
                <h1 className="text-xs uppercase tracking-[0.4em] font-bold text-white/40 mb-4">Discover</h1>
                <h2 className="text-5xl font-display font-bold">Search Films</h2>
              </div>
            </header>

            <form onSubmit={handleSearch} className="mb-12 space-y-4">
              <div className="relative w-full">
                {loading ? (
                  <RefreshCcw className="absolute left-6 top-1/2 -translate-y-1/2 text-white/40 animate-spin" size={24} />
                ) : (
                  <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-white/40" size={24} />
                )}
                <input
                  type="text"
                  placeholder="Type a film name, director, or cast..."
                  className="w-full bg-white/5 border border-white/10 rounded-full py-6 pl-16 pr-8 text-xl font-medium focus:outline-none focus:ring-2 focus:ring-white/20 transition-all placeholder:text-white/20"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                />
              </div>

              {/* Filters Bar */}
              <div className="flex flex-col sm:flex-row gap-4 w-full">
                <div className="flex-1">
                  <select
                    value={genreFilter}
                    onChange={(e) => setGenreFilter(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 text-white text-sm rounded-xl px-6 py-4 focus:outline-none focus:ring-1 focus:ring-white/20 appearance-none placeholder:text-white/40"
                  >
                    {popularGenres.map(g => (
                      <option key={`genre-opt-${g}`} value={g} className="bg-[#050505]">
                        {g === "All" ? "All Categories" : g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex-1">
                  <select
                    value={searchYear}
                    onChange={(e) => setSearchYear(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 text-white text-sm rounded-xl px-6 py-4 focus:outline-none focus:ring-1 focus:ring-white/20 appearance-none placeholder:text-white/40"
                  >
                    <option value="All" className="bg-[#050505]">All Years</option>
                    <option value="2020+" className="bg-[#050505]">2020s & Newer</option>
                    <option value="2010-2019" className="bg-[#050505]">2010s</option>
                    <option value="2000-2009" className="bg-[#050505]">2000s</option>
                    <option value="1990-1999" className="bg-[#050505]">1990s</option>
                    <option value="1980-1989" className="bg-[#050505]">1980s</option>
                    <option value="1970-1979" className="bg-[#050505]">Classic (1970s & Older)</option>
                  </select>
                </div>

                <div className="flex-1">
                  <select
                    value={searchRating}
                    onChange={(e) => setSearchRating(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 text-white text-sm rounded-xl px-6 py-4 focus:outline-none focus:ring-1 focus:ring-white/20 appearance-none placeholder:text-white/40"
                  >
                    <option value="All" className="bg-[#050505]">Any Rating</option>
                    <option value="9+" className="bg-[#050505]">Masterpiece (9.0+)</option>
                    <option value="8+" className="bg-[#050505]">Excellent (8.0+)</option>
                    <option value="7+" className="bg-[#050505]">Good (7.0+)</option>
                    <option value="6+" className="bg-[#050505]">Average (6.0+)</option>
                    <option value="5+" className="bg-[#050505]">Passable (5.0+)</option>
                  </select>
                </div>
              </div>
            </form>

            {loading && searchResults.length === 0 ? (
              <div className="flex justify-center py-20">
                <RefreshCcw className="animate-spin text-white/20" size={48} />
              </div>
            ) : searchResults.length === 0 && (searchQuery || genreFilter !== "All") && !loading ? (
              <div className="text-center py-20 text-white/40 italic flex flex-col items-center">
                <Search className="text-white/10 mb-4" size={48} />
                <p>No films found matching your search.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {searchResults.map(m => (
                  <MovieCard
                    key={m.imdbID}
                    movie={m}
                    onClick={() => handleMovieSelect(m)}
                    isWatched={watched.some(w => w.imdbID === m.imdbID)}
                    inWatchlist={watchlist.some(w => w.imdbID === m.imdbID)}
                    isFavorite={favorites.some(f => f.imdbID === m.imdbID)}
                    onToggleFavorite={(e) => { e.stopPropagation(); toggleFavorite(m); }}
                  />
                ))}
              </div>
            )}
          </div>
        );
      }

      case "watchlist": {
        const watchlistGenres = ["All", ...new Set(watchlist.flatMap(m => m.genres || []))].sort();
        const filteredWatchlist = listFilterGenre === "All" ? watchlist : watchlist.filter(m => m.genres?.includes(listFilterGenre));

        return (
          <div className="max-w-7xl mx-auto px-8 pt-12">
            <header className="mb-12">
              <h1 className="text-xs uppercase tracking-[0.4em] font-bold text-white/40 mb-4">Your List</h1>
              <h2 className="text-5xl font-display font-bold mb-8">Watchlist</h2>

              {watchlist.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-4 hide-scrollbar">
                  {watchlistGenres.map(g => (
                    <button
                      key={`filter-${g}`}
                      onClick={() => setListFilterGenre(g)}
                      className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${listFilterGenre === g ? 'bg-white text-black border-white' : 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10'}`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              )}
            </header>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {filteredWatchlist.map(m => (
                <MovieCard
                  key={m.imdbID}
                  movie={m}
                  onClick={() => handleMovieSelect(m)}
                  isWatched={watched.some(w => w.imdbID === m.imdbID)}
                  inWatchlist={true}
                  isFavorite={favorites.some(f => f.imdbID === m.imdbID)}
                  onToggleFavorite={(e) => { e.stopPropagation(); toggleFavorite(m); }}
                />
              ))}
              {watchlist.length === 0 && <p className="text-white/40 col-span-full py-12 text-center border border-dashed border-white/10 rounded-2xl">Your watchlist is empty.</p>}
            </div>
          </div>
        );
      }

      case "watched": {
        const watchedGenres = ["All", ...new Set(watched.flatMap(m => m.genres || []))].sort();
        const filteredWatched = listFilterGenre === "All" ? watched : watched.filter(m => m.genres?.includes(listFilterGenre));

        return (
          <div className="max-w-7xl mx-auto px-8 pt-12">
            <header className="mb-12">
              <h1 className="text-xs uppercase tracking-[0.4em] font-bold text-white/40 mb-4">History</h1>
              <h2 className="text-5xl font-display font-bold mb-8">Watched Films</h2>

              {watched.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-4 hide-scrollbar">
                  {watchedGenres.map(g => (
                    <button
                      key={`filter-w-${g}`}
                      onClick={() => setListFilterGenre(g)}
                      className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${listFilterGenre === g ? 'bg-white text-black border-white' : 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10'}`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              )}
            </header>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {filteredWatched.map(m => (
                <MovieCard
                  key={m.imdbID}
                  movie={m}
                  onClick={() => handleMovieSelect(m)}
                  isWatched={true}
                  inWatchlist={watchlist.some(w => w.imdbID === m.imdbID)}
                  isFavorite={favorites.some(f => f.imdbID === m.imdbID)}
                  onToggleFavorite={(e) => { e.stopPropagation(); toggleFavorite(m); }}
                />
              ))}
              {watched.length === 0 && <p className="text-white/40 col-span-full py-12 text-center border border-dashed border-white/10 rounded-2xl">You haven't logged any films yet.</p>}
            </div>
          </div>
        );
      }

      case "reviews": {
        const sortedReviews = [...reviews].sort((a, b) => {
          if (reviewSort === "newest") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
          if (reviewSort === "oldest") return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          if (reviewSort === "highest") return (b.rating || 0) - (a.rating || 0);
          if (reviewSort === "lowest") return (a.rating || 0) - (b.rating || 0);
          return 0;
        });

        return (
          <div className="max-w-4xl mx-auto px-8 pt-12">
            <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <h1 className="text-xs uppercase tracking-[0.4em] font-bold text-white/40 mb-4">Your Thoughts</h1>
                <h2 className="text-5xl font-display font-bold">Recent Reviews</h2>
              </div>
              {reviews.length > 0 && (
                <select
                  value={reviewSort}
                  onChange={(e) => setReviewSort(e.target.value as any)}
                  className="bg-white/5 border border-white/10 text-white text-sm rounded-xl px-4 py-2 focus:outline-none focus:ring-1 focus:ring-white/20 appearance-none max-w-[200px]"
                >
                  <option value="newest" className="bg-[#050505]">Newest First</option>
                  <option value="oldest" className="bg-[#050505]">Oldest First</option>
                  <option value="highest" className="bg-[#050505]">Highest Rated</option>
                  <option value="lowest" className="bg-[#050505]">Lowest Rated</option>
                </select>
              )}
            </header>
            <div className="space-y-8">
              {sortedReviews.map(r => {
                // Find associated movie from states to get the graphical metadata
                const movie = watched.find(m => m.imdbID === r.imdbID) ||
                  watchlist.find(m => m.imdbID === r.imdbID) ||
                  favorites.find(m => m.imdbID === r.imdbID);

                // If movie data is no longer locally cached, provide fallback data
                const displayTitle = movie?.title || "Unknown Film";
                const displayPoster = movie?.poster_url || `https://via.placeholder.com/400x600?text=No+Poster`;

                return (
                  <div key={r.imdbID} className="glass p-8 rounded-2xl flex gap-8">
                    <div className="w-24 shrink-0 aspect-[2/3] rounded-lg overflow-hidden shadow-xl">
                      <img
                        src={displayPoster}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `https://placehold.co/400x600/1a1a1a/ffffff?text=${encodeURIComponent(displayTitle)}`;
                        }}
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-2xl font-display font-bold">{displayTitle}</h3>
                          <div className="flex gap-1 mt-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} size={14} fill={i < (r.rating || 0) ? "white" : "none"} className={i < (r.rating || 0) ? "text-white" : "text-white/20"} />
                            ))}
                          </div>
                        </div>
                        <span className="text-[10px] uppercase tracking-widest text-white/30">
                          {new Date(r.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-white/70 leading-relaxed italic">"{r.review_text}"</p>
                    </div>
                  </div>
                );
              })}
              {reviews.length === 0 && <p className="text-white/40 py-12 text-center border border-dashed border-white/10 rounded-2xl">No reviews yet.</p>}
            </div>
          </div>
        );
      }

      case "profile": {
        // Compute creative stats!

        // 1. Ratings Distribution
        const ratingsMap = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        reviews.forEach(r => { if (r.rating) ratingsMap[r.rating as keyof typeof ratingsMap]++; });
        const ratingsData = Object.keys(ratingsMap).map(k => ({ rating: `${k} Star`, count: ratingsMap[k as unknown as keyof typeof ratingsMap] }));

        // 2. Favorite Genres
        const genreMap: Record<string, number> = {};
        [...watched, ...favorites].forEach(m => {
          m.genres?.forEach(g => { genreMap[g] = (genreMap[g] || 0) + 1; });
        });
        const genreData = Object.entries(genreMap).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);
        const COLORS = ['#22c55e', '#3b82f6', '#eab308', '#ec4899', '#a855f7'];

        // 3. Decades
        const decadeMap: Record<string, number> = {};
        watched.forEach(m => {
          if (m.year) {
            const dec = Math.floor(m.year / 10) * 10;
            decadeMap[`${dec}s`] = (decadeMap[`${dec}s`] || 0) + 1;
          }
        });
        const decadeData = Object.entries(decadeMap).map(([decade, count]) => ({ decade, count })).sort((a, b) => a.decade.localeCompare(b.decade));

        // 4. Watch Time Calculation
        let totalMinutes = 0;
        watched.forEach(m => {
          if (m.runtime) {
            const hMatch = m.runtime.match(/(\d+)\s*h/i);
            const mMatch = m.runtime.match(/(\d+)\s*m/i);
            const h = hMatch ? parseInt(hMatch[1]) : 0;
            const mins = mMatch ? parseInt(mMatch[1]) : 0;
            totalMinutes += (h * 60) + mins;
          }
        });
        const watchHours = Math.floor(totalMinutes / 60);
        const watchMins = totalMinutes % 60;
        const watchTimeString = `${watchHours}h ${watchMins}m`;

        // 5. Activity Calendar
        const activityMap: Record<string, number> = {};
        reviews.forEach(r => {
          const dString = new Date(r.created_at).toISOString().split('T')[0];
          activityMap[dString] = (activityMap[dString] || 0) + 1;
        });

        const calendarData = Array.from({ length: 365 }).map((_, i) => {
          const d = subDays(new Date(), 364 - i);
          const dString = format(d, 'yyyy-MM-dd');
          return {
            date: dString,
            count: activityMap[dString] || 0,
            level: Math.min((activityMap[dString] || 0), 4) as 0 | 1 | 2 | 3 | 4,
          }
        });

        return (
          <div className="max-w-4xl mx-auto px-8 pt-12">
            <header className="mb-12 flex items-center gap-8">
              <div className="relative group">
                <motion.div
                  whileHover={!isEditingProfile ? { scale: 1.05 } : {}}
                  whileTap={!isEditingProfile ? { scale: 0.95 } : {}}
                  onClick={() => !isEditingProfile && setView('home')}
                  className={`w-32 h-32 bg-white/5 rounded-full flex items-center justify-center border border-white/10 overflow-hidden relative ${!isEditingProfile ? 'cursor-pointer' : ''}`}
                >
                  {profilePhoto ? (
                    <img src={profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <User size={64} className="text-white/20 group-hover:text-white/40 transition-colors" />
                  )}

                  {!isEditingProfile && (
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <span className="text-[10px] font-bold uppercase tracking-widest">Home</span>
                    </div>
                  )}

                  {isEditingProfile && (
                    <label className="absolute inset-0 bg-black/40 hover:bg-black/60 flex flex-col items-center justify-center cursor-pointer transition-colors backdrop-blur-[2px]">
                      <Camera size={24} className="text-white mb-2" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white">Change</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                    </label>
                  )}
                </motion.div>

                {isEditingProfile && profilePhoto && (
                  <button
                    onClick={() => setProfilePhoto(null)}
                    className="absolute top-0 right-0 bg-red-500 text-white p-2 rounded-full shadow-lg hover:bg-red-600 transition-colors z-10"
                    title="Remove Photo"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              <div className="flex-1">
                {isEditingProfile ? (
                  <div className="flex flex-col sm:flex-row items-start gap-4">
                    <div className="space-y-2 flex-1 w-full max-w-sm">
                      <input
                        className="bg-transparent border-b-2 border-white/20 px-0 py-1 text-5xl font-display font-bold text-white w-full focus:outline-none focus:border-white transition-colors"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        placeholder="Name"
                        autoFocus
                      />
                      <input
                        className="bg-transparent border-b border-white/10 px-0 py-1 text-xs font-bold text-white/40 uppercase tracking-widest w-full focus:outline-none focus:border-white/40 transition-colors"
                        value={profileDescription}
                        onChange={(e) => setProfileDescription(e.target.value)}
                        placeholder="Description"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={async (e) => {
                        e.preventDefault();
                        e.stopPropagation();

                        console.log("✅ SAVE CLICKED", {
                          profileName,
                          profileDescription,
                          hasPhoto: !!profilePhoto,
                          isEditingProfile,
                          time: new Date().toISOString(),
                        });

                        try {
                          console.log("⏳ calling saveProfileChanges...");
                          await saveProfileChanges();
                          console.log("✅ saveProfileChanges finished");
                        } catch (err) {
                          console.error("❌ saveProfileChanges threw error:", err);
                        }
                      }}
                      className="mt-2 flex items-center gap-2 px-6 py-3 bg-white text-black hover:bg-white/90 rounded-full font-bold uppercase tracking-widest text-[10px] transition-transform hover:scale-105 active:scale-95 shrink-0 shadow-[0_0_20px_rgba(255,255,255,0.3)]"
                    >
                      <Check size={14} /> Save Profile
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-8">
                    <div>
                      <h1 className="text-5xl font-display font-bold mb-2">
                        {profileName || "Your Profile"}
                      </h1>
                      <p className="text-white/40 uppercase tracking-widest text-xs font-bold">
                        {profileDescription || "Film Enthusiast"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/5 rounded-full text-white/80 hover:text-white transition-all text-[10px] font-bold uppercase tracking-widest mt-2 sm:mt-0"
                      title="Edit Profile"
                    >
                      <Edit2 size={14} /> Edit Profile
                    </button>
                  </div>
                )}
              </div>
            </header>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-12">
              {[
                { label: 'Watched', value: watched.length },
                { label: 'Watchlist', value: watchlist.length },
                { label: 'Favorites', value: favorites.length },
                { label: 'Reviews', value: reviews.length },
                { label: 'Watch Time', value: watchTimeString },
              ].map((stat) => (
                <div key={stat.label} className="glass p-6 rounded-2xl text-center flex flex-col items-center justify-center">
                  <div className={`font-display font-bold mb-1 ${stat.label === 'Watch Time' ? 'text-xl' : 'text-3xl'}`}>{stat.value}</div>
                  <div className="text-[10px] uppercase tracking-widest text-white/40 font-bold mt-auto">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="glass p-6 sm:p-8 rounded-2xl mb-12">
              <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-white/40 mb-6">Activity Log</h3>
              <div className="w-full overflow-x-auto pb-2 hide-scrollbar">
                <div className="w-max mx-auto pr-8">
                  <ActivityCalendar
                    data={calendarData}
                    blockSize={10}
                    blockMargin={3}
                    fontSize={12}
                    theme={{ light: ['#ffffff10', '#16a34a', '#15803d', '#166534', '#14532d'], dark: ['#ffffff10', '#16a34a', '#15803d', '#166534', '#14532d'] }}
                    labels={{
                      legend: {
                        less: 'Less',
                        more: 'More'
                      },
                      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
                      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
                      totalCount: '{{count}} actions in the last year',
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
              <div className="glass p-8 rounded-2xl">
                <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-white/40 mb-6">Ratings Distribution</h3>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ratingsData}>
                      <XAxis dataKey="rating" stroke="#ffffff40" fontSize={10} tickLine={false} axisLine={false} />
                      <RechartsTooltip cursor={{ fill: '#ffffff10' }} contentStyle={{ backgroundColor: '#050505', border: '1px solid #333', borderRadius: '8px' }} />
                      <Bar dataKey="count" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {genreData.length > 0 ? (
                <div className="glass p-8 rounded-2xl">
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-white/40 mb-4">Top Genres</h3>
                  <div className="h-48 flex flex-col items-center">
                    <ResponsiveContainer width="100%" height="80%">
                      <PieChart>
                        <Pie data={genreData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={5} dataKey="count">
                          {genreData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip contentStyle={{ backgroundColor: '#050505', border: '1px solid #333', borderRadius: '8px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex justify-center gap-3 mt-2 flex-wrap max-h-1/5">
                      {genreData.slice(0, 3).map((g, i) => (
                        <div key={g.name} className="flex items-center gap-1 text-[10px]">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                          <span className="text-white/70 truncate max-w-[60px]">{g.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="glass p-8 rounded-2xl flex items-center justify-center">
                  <p className="text-xs text-white/20 italic">Watch films to see your top genres.</p>
                </div>
              )}

              {decadeData.length > 0 && (
                <div className="glass p-8 rounded-2xl md:col-span-2">
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-white/40 mb-6">Eras Explored</h3>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={decadeData}>
                        <XAxis dataKey="decade" stroke="#ffffff40" fontSize={10} tickLine={false} axisLine={false} />
                        <RechartsTooltip cursor={{ fill: '#ffffff10' }} contentStyle={{ backgroundColor: '#050505', border: '1px solid #333', borderRadius: '8px' }} />
                        <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-12 mb-12">
              {favorites.length > 0 && (
                <section>
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-white/40 mb-6 flex items-center gap-2"><Heart size={14} className="text-red-500" fill="currentColor" /> Your Favorites</h3>
                  <div className="flex gap-4 overflow-x-auto pb-4 snap-x hide-scrollbar">
                    {favorites.map(f => (
                      <div key={`fav-${f.imdbID}`} className="min-w-[120px] max-w-[150px] w-[30vw] shrink-0 snap-start">
                        <MovieCard
                          movie={f}
                          onClick={() => setSelectedMovie(f)}
                          isFavorite={true}
                          onToggleFavorite={(e) => { e.stopPropagation(); toggleFavorite(f); }}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}


            </div>
          </div>
        );
      }
    }
  };

  const handleNavClick = (v: View) => {
    setView(v);
    setSelectedMovie(null);
  };

  return (
    <div className="min-h-screen sm:pl-20">
      <Navbar currentView={view} setView={handleNavClick} />

      <main className="pb-32 sm:pb-12">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={view + (selectedMovie?.imdbID || "")}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>

        {cropModalOpen && uploadedImage && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass w-full max-w-md p-6 rounded-3xl flex flex-col gap-6 shadow-2xl relative"
            >
              <h2 className="text-xl font-display font-bold text-center tracking-widest uppercase text-white/80">Adjust Photo</h2>

              <div className="relative w-full h-80 rounded-2xl overflow-hidden bg-black/50 border border-white/10">
                <Cropper
                  image={uploadedImage}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={(croppedArea, croppedAreaPixels) => setCroppedAreaPixels(croppedAreaPixels)}
                  cropShape="round"
                  showGrid={false}
                />
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setCropModalOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-white/20 text-white hover:bg-white/10 font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmCrop}
                  className="flex-1 py-3 rounded-xl bg-green-500 text-black font-bold hover:bg-green-600 transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)]"
                >
                  Apply
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </main>
    </div>
  );
}
