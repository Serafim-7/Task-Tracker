# Task-Tracker

Features added:
- Due dates with overdue highlighting
- Priority levels: low / medium / high
- Categories: Work, Personal, Study, Other (preset)
-

## Requirements
- PHP 7.4+ with PDO SQLite enabled

## Run locally
1. Extract and open a terminal in the project folder
2. Run:

```
php -S 0.0.0.0:8000 -t public
```

3. Open http://localhost:8000

The SQLite database will be created automatically at `data/tasks.db`.
