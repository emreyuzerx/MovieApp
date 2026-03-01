# FavMovie

A private, client-side cinematic journal.

---

## Philosophy

FavMovie is built on a simple principle:

Your taste is yours.

No backend.
No accounts.
No tracking.
No analytics.

All user data is stored locally using IndexedDB.

---

## Stack

React  
TypeScript  
Vite  
TailwindCSS  
Framer Motion  
OMDb API  
IndexedDB  

---

## Features

- Movie search via OMDb  
- Watchlist management  
- Mark movies as watched  
- Favorites system  
- Personal ratings & reviews  
- Editable profile (name, description, photo crop)  
- Genre-based recommendation logic  
- Persistent local storage  

---

## Architecture

Remote data:
- Movie metadata from OMDb API

Local data:
- Watchlist  
- Watched  
- Favorites  
- Reviews  
- Profile  

Everything user-generated remains in the browser.

---

## Project Structure

```
src/
├─ services/
│  ├─ dbService.ts
│  └─ omdbService.ts
├─ components/
├─ types.ts
└─ App.tsx
```

---

## Setup

Clone:

```
git clone https://github.com/emreyuzerx/favmovie.git
cd favmovie
```

Install dependencies:

```
npm install
```

Create a .env file:

```
VITE_OMDB_API_KEY=your_api_key_here
```

Run the development server:

```
npm run dev
```

---

## Privacy

FavMovie does not use any external database.
No authentication system is implemented.
No analytics or tracking scripts are included.

Clearing browser storage will remove all saved data.

---

## Future Improvements

- Progressive Web App support  
- Export / Import backup  
- Advanced recommendation engine  
- UI theme customization  

---

## Author

Emre Yüzer  
https://github.com/emreyuzerx

---

Curate your cinema.  
Own your narrative.