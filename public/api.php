<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

$dbFile = __DIR__ . '/../data/tasks.db';
if (!file_exists(dirname($dbFile))) mkdir(dirname($dbFile), 0755, true);
$pdo = new PDO('sqlite:' . $dbFile);
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

// Create table if missing (added due_date, priority, category)
$pdo->exec("CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    completed INTEGER NOT NULL DEFAULT 0,
    due_date TEXT,
    priority TEXT DEFAULT 'medium',
    category TEXT DEFAULT 'Other',
    created_at TEXT NOT NULL,
    updated_at TEXT
);");

$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$script = '/' . basename(__FILE__);
if (strpos($path, $script) === 0) $path = substr($path, strlen($script));
$path = trim($path, '/');
$parts = $path === '' ? [] : explode('/', $path);
$method = $_SERVER['REQUEST_METHOD'];
$body = json_decode(file_get_contents('php://input'), true) ?: [];
function json($d, $c=200){ http_response_code($c); echo json_encode($d); exit; }

try {
    if (count($parts) == 0) json(['ok'=>true,'msg'=>'Task Tracker API. Use /api.php/tasks']);
    if ($parts[0] !== 'tasks') json(['error'=>'Not Found'],404);
    $id = isset($parts[1]) && is_numeric($parts[1]) ? (int)$parts[1] : null;

    if ($method === 'GET' && $id === null){
        $r = $pdo->query('SELECT * FROM tasks ORDER BY id DESC')->fetchAll(PDO::FETCH_ASSOC);
        json($r);
    }

    if ($method === 'GET' && $id !== null){
        $s = $pdo->prepare('SELECT * FROM tasks WHERE id = ?');
        $s->execute([$id]);
        $t = $s->fetch(PDO::FETCH_ASSOC);
        if (!$t) json(['error'=>'Not found'],404);
        json($t);
    }

    if ($method === 'POST' && $id === null){
        $title = trim($body['title'] ?? '');
        $description = trim($body['description'] ?? '');
        $due_date = trim($body['due_date'] ?? '');
        $priority = in_array(($body['priority'] ?? 'medium'), ['low','medium','high']) ? $body['priority'] : 'medium';
        $category = in_array(($body['category'] ?? 'Other'), ['Work','Personal','Study','Other']) ? $body['category'] : 'Other';
        if ($title === '') json(['error'=>'Title required'],422);
        $now = (new DateTime())->format(DateTime::ATOM);
        $s = $pdo->prepare('INSERT INTO tasks (title,description,completed,due_date,priority,category,created_at) VALUES (?,?,?,?,?,?,?)');
        $s->execute([$title,$description,0, $due_date, $priority, $category, $now]);
        $nid = $pdo->lastInsertId();
        $s = $pdo->prepare('SELECT * FROM tasks WHERE id = ?');
        $s->execute([$nid]);
        json($s->fetch(PDO::FETCH_ASSOC),201);
    }

    if (($method === 'PUT' || $method === 'POST') && $id !== null){
        $s = $pdo->prepare('SELECT * FROM tasks WHERE id = ?');
        $s->execute([$id]);
        $t = $s->fetch(PDO::FETCH_ASSOC);
        if (!$t) json(['error'=>'Not found'],404);

        $title = array_key_exists('title',$body) ? trim($body['title']) : $t['title'];
        $description = array_key_exists('description',$body) ? trim($body['description']) : $t['description'];
        $completed = array_key_exists('completed',$body) ? ($body['completed'] ? 1 : 0) : $t['completed'];
        $due_date = array_key_exists('due_date',$body) ? trim($body['due_date']) : $t['due_date'];
        $priority = array_key_exists('priority',$body) && in_array($body['priority'], ['low','medium','high']) ? $body['priority'] : $t['priority'];
        $category = array_key_exists('category',$body) && in_array($body['category'], ['Work','Personal','Study','Other']) ? $body['category'] : $t['category'];

        $now = (new DateTime())->format(DateTime::ATOM);
        $s = $pdo->prepare('UPDATE tasks SET title = ?, description = ?, completed = ?, due_date = ?, priority = ?, category = ?, updated_at = ? WHERE id = ?');
        $s->execute([$title,$description,$completed,$due_date,$priority,$category,$now,$id]);

        $s = $pdo->prepare('SELECT * FROM tasks WHERE id = ?');
        $s->execute([$id]);
        json($s->fetch(PDO::FETCH_ASSOC));
    }

    if ($method === 'DELETE' && $id !== null){
        $s = $pdo->prepare('DELETE FROM tasks WHERE id = ?');
        $s->execute([$id]);
        json(['ok'=>true]);
    }

    json(['error'=>'Bad Request'],400);

} catch (Exception $e){
    json(['error'=>$e->getMessage()],500);
}
?>