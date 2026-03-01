import { Movie, Review, Profile } from "../types";

const DB_NAME = "FavMovieDB";
const DB_VERSION = 2;
const PROFILE_ID = "me";

export const STORES = {
    WATCHLIST: "watchlist",
    WATCHED: "watched",
    FAVORITES: "favorites",
    REVIEWS: "reviews",
    PROFILE: "profile",
} as const;

let dbInstance: IDBDatabase | null = null;

export const initDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
        if (dbInstance) {
            resolve(dbInstance);
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = (event) => {
            console.error("IndexedDB Error:", event);
            reject("Error opening database");
        };

        request.onsuccess = (event) => {
            dbInstance = (event.target as IDBOpenDBRequest).result;
            resolve(dbInstance);
        };

        request.onupgradeneeded = (event) => {
            const db = (event.target as IDBOpenDBRequest).result;

            // Create object stores if they don't exist
            // We use imdbID as the keyPath since OMDb's imdbID is our primary key
            if (!db.objectStoreNames.contains(STORES.WATCHLIST)) {
                db.createObjectStore(STORES.WATCHLIST, { keyPath: "imdbID" });
            }
            if (!db.objectStoreNames.contains(STORES.WATCHED)) {
                db.createObjectStore(STORES.WATCHED, { keyPath: "imdbID" });
            }
            if (!db.objectStoreNames.contains(STORES.FAVORITES)) {
                db.createObjectStore(STORES.FAVORITES, { keyPath: "imdbID" });
            }
            if (!db.objectStoreNames.contains(STORES.REVIEWS)) {
                db.createObjectStore(STORES.REVIEWS, { keyPath: "imdbID" });
            }
            if (!db.objectStoreNames.contains(STORES.PROFILE)) {
                db.createObjectStore(STORES.PROFILE, { keyPath: "id" });
            }
        };
    });
};

export const getAllItems = async <T>(storeName: string): Promise<T[]> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readonly");
        const store = transaction.objectStore(storeName);
        const request = store.getAll();

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => reject(request.error);
    });
};

export const putItem = async <T>(storeName: string, item: T): Promise<void> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readwrite");
        const store = transaction.objectStore(storeName);
        const request = store.put(item);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
};

export const deleteItem = async (storeName: string, id: string): Promise<void> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readwrite");
        const store = transaction.objectStore(storeName);
        const request = store.delete(id);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });

};

export const getProfile = async (): Promise<Profile | null> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORES.PROFILE, "readonly");
        const store = transaction.objectStore(STORES.PROFILE);
        const request = store.get(PROFILE_ID);

        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
    });
};

export const saveProfile = async (profile: Profile): Promise<void> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORES.PROFILE, "readwrite");
        const store = transaction.objectStore(STORES.PROFILE);
        const request = store.put(profile);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
};
