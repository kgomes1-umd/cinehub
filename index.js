const express = require('express');
const bodyParser = require('body-parser');
const supabaseClient = require('@supabase/supabase-js');
const dotenv = require('dotenv');

const app = express();
const port = 3000;
dotenv.config();

app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_KEY. Copy .env.example to .env and fill it in.');
}

const supabase = supabaseClient.createClient(supabaseUrl, supabaseKey);

const omdbKey = process.env.OMDB_KEY;

async function omdbRequest(params) {
  if (!omdbKey) {
    throw new Error('Missing OMDB_KEY. Copy .env.example to .env and fill it in.');
  }

  const url = 'https://www.omdbapi.com/?apikey=' + omdbKey + '&' + params;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('OMDb request failed with status ' + response.status);
  }

  return response.json();
}

app.get('/', (req, res) => {
  res.sendFile('public/index.html', { root: __dirname });
});

app.get('/movies', async (req, res) => {
  const query = req.query.q;

  if (!query) {
    res.statusCode = 400;
    res.json({ message: 'A search query is required' });
    return;
  }

  console.log('Attempting to search movies for: ' + query);

  try {
    const data = await omdbRequest('s=' + encodeURIComponent(query));
    console.log('Recieved ' + (data.Search ? data.Search.length : 0) + ' results');
    res.json(data.Search || []);
  } catch (error) {
    console.log(`Error: ${error.message}`);
    res.statusCode = 500;
    res.json({ message: 'An error occurred when attempting to search for movies' });
  }
});

app.get('/movie', async (req, res) => {
  const imdbId = req.query.id;

  if (!imdbId) {
    res.statusCode = 400;
    res.json({ message: 'An imdb id is required' });
    return;
  }

  console.log('Attempting to get movie details for: ' + imdbId);

  try {
    const data = await omdbRequest('i=' + encodeURIComponent(imdbId) + '&plot=full');

    if (data.Error) {
      res.statusCode = 404;
      res.json({ message: data.Error });
      return;
    }

    res.json(data);
  } catch (error) {
    console.log(`Error: ${error.message}`);
    res.statusCode = 500;
    res.json({ message: 'An error occurred when attempting to get movie details' });
  }
});

app.get('/favorites', async (req, res) => {
  console.log('Attempting to get all Favorites');

  const { data, error } = await supabase
    .from('favorite')
    .select()
    .order('created_at', { ascending: false });

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to retrieve your data',
    });
  } else {
    console.log(`Recieved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.post('/favorite', async (req, res) => {
  console.log('Attempting to add Favorite');
  console.log(`Request: ${JSON.stringify(req.body)}`);

  const imdbId = req.body.imdb_id;
  const title = req.body.title;
  const rating = parseFloat(req.body.imdb_rating);

  if (!imdbId || !title) {
    res.statusCode = 400;
    res.json({ message: 'imdb_id and title are required' });
    return;
  }

  const { data: existing, error: existingError } = await supabase
    .from('favorite')
    .select('id')
    .eq('imdb_id', imdbId)
    .limit(1);

  if (existingError) {
    console.log(`Error: ${JSON.stringify(existingError)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to save your data',
    });
    return;
  }

  if (existing.length > 0) {
    console.log(`Movie ${imdbId} is already saved`);
    res.statusCode = 409;
    res.json({ message: 'Movie is already in your watchlist' });
    return;
  }

  const { data, error } = await supabase
    .from('favorite')
    .insert([
      {
        imdb_id: imdbId,
        title: title,
        year: req.body.year || null,
        poster_url: req.body.poster_url || null,
        imdb_rating: isNaN(rating) ? null : rating,
        genre: req.body.genre || null,
        note: req.body.note || null,
      },
    ])
    .select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to save your data',
    });
  } else {
    console.log(`Saved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.delete('/favorite/:imdbId', async (req, res) => {
  console.log('Attempting to remove Favorite: ' + req.params.imdbId);

  const { data, error } = await supabase
    .from('favorite')
    .delete()
    .eq('imdb_id', req.params.imdbId)
    .select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to remove your data',
    });
  } else {
    console.log(`Removed Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`App is available on port: ${port}`);
  });
}

module.exports = app;
