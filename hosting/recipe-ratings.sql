CREATE TABLE IF NOT EXISTS recipe_rating_totals (
  recipe TEXT PRIMARY KEY,
  rating_count INTEGER NOT NULL CHECK (typeof(rating_count) = 'integer' AND rating_count >= 0),
  rating_sum INTEGER NOT NULL CHECK (typeof(rating_sum) = 'integer' AND rating_sum BETWEEN rating_count AND 5 * rating_count)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS recipe_ratings (
  recipe TEXT NOT NULL REFERENCES recipe_rating_totals(recipe),
  token_hash BLOB NOT NULL CHECK (typeof(token_hash) = 'blob' AND length(token_hash) = 32),
  rating INTEGER NOT NULL CHECK (rating IN (1, 2, 3, 4, 5)),
  PRIMARY KEY (recipe, token_hash)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS recipe_rating_limits (
  recipe TEXT PRIMARY KEY,
  minute INTEGER NOT NULL,
  submissions INTEGER NOT NULL CHECK (submissions > 0)
) WITHOUT ROWID;

CREATE TRIGGER IF NOT EXISTS recipe_rating_insert AFTER INSERT ON recipe_ratings
BEGIN
  UPDATE recipe_rating_totals
  SET rating_count = rating_count + 1, rating_sum = rating_sum + NEW.rating
  WHERE recipe = NEW.recipe;
END;

CREATE TRIGGER IF NOT EXISTS recipe_rating_change AFTER UPDATE OF rating, recipe ON recipe_ratings
WHEN NEW.rating <> OLD.rating OR NEW.recipe <> OLD.recipe
BEGIN
  SELECT RAISE(ABORT, 'Cannot move a rating between recipes') WHERE NEW.recipe <> OLD.recipe;
  UPDATE recipe_rating_totals SET rating_sum = rating_sum + NEW.rating - OLD.rating
  WHERE recipe = NEW.recipe;
END;

CREATE TRIGGER IF NOT EXISTS recipe_rating_delete AFTER DELETE ON recipe_ratings
BEGIN
  UPDATE recipe_rating_totals
  SET rating_count = rating_count - 1, rating_sum = rating_sum - OLD.rating
  WHERE recipe = OLD.recipe;
END;

-- Initialize the recipe even with no votes. Reapplying the migration recomputes
-- totals from the votes, so it neither resets nor double-counts existing scores.
INSERT INTO recipe_rating_totals (recipe, rating_count, rating_sum)
SELECT 'tomato-eggs', count(*), coalesce(sum(rating), 0)
FROM recipe_ratings WHERE recipe = 'tomato-eggs'
ON CONFLICT(recipe) DO UPDATE SET rating_count = excluded.rating_count, rating_sum = excluded.rating_sum;
