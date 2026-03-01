import type { OmdbMovieDetail, OmdbSearchResponse } from "../types";

const API_KEY = import.meta.env.VITE_OMDB_API_KEY as string;
const BASE_URL = (import.meta.env.VITE_OMDB_BASE_URL as string) || "https://www.omdbapi.com/";

if (!API_KEY) {
  console.warn("VITE_OMDB_API_KEY bulunamadı. .env dosyasını kontrol et.");
}

async function request<T>(params: Record<string, string>) {
  const url = new URL(BASE_URL);
  url.searchParams.set("apikey", API_KEY);

  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const res = await fetch(url.toString());
  const data = await res.json();

  // OMDb hata formatı: { Response: "False", Error: "Movie not found!" }
  if (data?.Response === "False") {
    throw new Error(data?.Error || "OMDb error");
  }

  return data as T;
}

async function translateToEnglish(text: string): Promise<string> {
  try {
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=tr|en`);
    const data = await res.json();
    if (data && data.responseData && data.responseData.translatedText) {
      if (!data.responseData.translatedText.includes("MYMEMORY WARNING")) {
        return data.responseData.translatedText;
      }
    }
  } catch (err) {
    console.error("Translation error:", err);
  }
  return text;
}

export async function searchMovies(query: string, page = 1) {
  try {
    return await request<OmdbSearchResponse>({
      s: query,
      type: "movie",
      page: String(page),
    });
  } catch (error: any) {
    if (error.message.includes("Movie not found")) {
      const translated = await translateToEnglish(query);
      if (translated && translated.toLowerCase() !== query.toLowerCase()) {
        console.log(`Original query: "${query}" -> Translated: "${translated}"`);
        return await request<OmdbSearchResponse>({
          s: translated,
          type: "movie",
          page: String(page),
        });
      }
    }
    throw error;
  }
}

export async function getMovieById(imdbID: string) {
  return request<OmdbMovieDetail>({
    i: imdbID,
    plot: "full",
  });
}