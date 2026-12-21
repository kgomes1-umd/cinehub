# CineHub

[CineHub](https://cinehub-zeta.vercel.app/) is a movie discovery web app. Search for movies powered by the Open Movie Database (OMDb), open a movie's details in a dialogue (plot, genre, runtime, rating), then save titles to your watchlist stored in Supabase, and see the genres you like charted on the Favorites page.

**Targets:** Chrome, Firefox, Safari and Edge. The layout adapts to small screens but mobile is not a primary target.

**Developer Manual:** [docs/developer-manual.md](docs/developer-manual.md), also included below.

---

## Cinehub Dev Manual

### How the system is put together

- `index.js` - one Express server. It serves everything in `public/` as static files and exposes the JSON API described below.
- Supabase - a Postgres database holding the `favorite` table.
- OMDb (`omdbapi.com`) - the external movie data provider.
- Chart.js - the genre doughnut chart on the Favorites page.
- Swiper - the poster carousel on the Home page.

### Install the application and all dependencies

1. Install [Node.js](https://nodejs.org) (version 18 or newer - the server uses the built-in `fetch`).
2. Install dependencies from the project root

    ```
    npm install
    ```

3. Create a `.env` file in the project root (see `.env.example`) and fill these in

    ```
    SUPABASE_URL=...
    SUPABASE_KEY=...
    OMDB_KEY=...
    ```

4. In your Supabase project, open the SQL editor and execute

    ```sql
    create table favorite (
        id bigint generated always as identity primary key,
        imdb_id text not null,
        title text not null,
        year text,
        poster_url text,
        imdb_rating numeric(3,1),
        genre text,
        note text,
        created_at timestamptz default now()
    );

    alter table favorite enable row level security;
    create policy "allow anon access" on favorite
        for all using (true) with check (true);
    ```

### Run the application on a server

```
npm start
```

The server runs at `http://localhost:3000` and restarts automatically when files change.

### API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Serves the Home page (`public/index.html`) |
| GET | `/movies?q=<query>` | Searches OMDb. Returns an array of `{ Title, Year, imdbID, Type, Poster }`. 400 if `q` is missing. |
| GET | `/movie?id=<imdbID>` | Full details for one movie from OMDb (plot, genre, runtime, rating...). 400 if `id` is missing, 404 if OMDb does not know the movie. |
| GET | `/favorites` | Returns every saved favorite from Supabase, newest first. |
| POST | `/favorite` | Saves media as a favorite, JSON body: `imdb_id` and `title` (required), `year`, `poster_url`, `imdb_rating`, `genre`, `note` (optional). Returns the inserted row. 400 if required fields are missing, 409 if the movie is already saved. |
| DELETE | `/favorite/:imdbId` | Removes the saved rows for that IMDB id from Supabase and returns the removed rows. |

The front end never interacts with supabase or OMDb directly.

### Known bugs

- User accounts haven't been implemented yet :D
- Star state is only refreshed on page load, so changes made in another tab show up after a reload.
- The OMDb free key is limited to 1000 requests per day.

### Roadmap for future development

- **Accounts:** sign up / log in (username + password, stored in Supabase) so each person has their own watchlist.
- **Social features:** view other people's public favorites, share thoughts, comment on favorites, favorite clips and cast members (with spoiler hiding for notes and comments).
- **Media:** a video player (for example a YouTube trailer embed) or for clip embedding
- **Watchlist polish:** a database-level unique constraint on `imdb_id` and pagination for search results.

### Deploying to Vercel

1. Push this repository to GitHub and make it public.
2. In Vercel, choose "Add New Project" and import the repository.
3. Add `SUPABASE_URL`, `SUPABASE_KEY` and `OMDB_KEY` under the project's Environment Variables.


### Credits

- Movie data: [OMDb API](https://www.omdbapi.com)
- Placeholder cat: [Asian tabby cat transparent](https://commons.wikimedia.org/wiki/File:Asian_tabby_cat_transparent.png) by Matt Buck, CC-BY (background removed by YukiKoKo on Wikimedia Commons)
