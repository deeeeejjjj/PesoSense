<?php
/**
 * PesoSense - Budgets API 
 * 
 * GET    /api/budgets.php              - list for month/year with live spending
 * POST   /api/budgets.php              - create or upsert
 * PUT    /api/budgets.php?id=1         - update limit
 * DELETE /api/budgets.php?id=1         - delete
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once '../includes/db.php';

session_start();
$userId = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : 1;

$method = $_SERVER['REQUEST_METHOD'];
$input  = json_decode(file_get_contents('php://input'), true) ?? [];
$pdo    = getDB();

try {
    switch ($method) {

        case 'GET':
            $month = isset($_GET['month']) ? (int)$_GET['month'] : (int)date('n');
            $year  = isset($_GET['year'])  ? (int)$_GET['year']  : (int)date('Y');

            $stmt = $pdo->prepare("
                SELECT b.id, b.budget_limit, b.month, b.year,
                       c.id   AS category_id,
                       c.name AS category_name,
                       c.icon,
                       c.color,
                       c.type AS cat_type,
                       IFNULL(SUM(t.amount), 0) AS spent
                FROM budgets b
                JOIN categories c ON b.category_id = c.id
                LEFT JOIN transactions t
                    ON  t.category_id      = c.id
                    AND t.user_id          = b.user_id
                    AND t.type             = 'expense'
                    AND MONTH(t.transaction_date) = b.month
                    AND YEAR(t.transaction_date)  = b.year
                WHERE b.user_id = ? AND b.month = ? AND b.year = ?
                GROUP BY b.id, c.id
                ORDER BY c.id
            ");
            $stmt->execute([$userId, $month, $year]);
            echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);
            break;

        case 'POST':
            $required = ['category_id', 'budget_limit'];
            foreach ($required as $f) {
                if (!isset($input[$f])) {
                    http_response_code(400);
                    echo json_encode(['success' => false, 'message' => "Field '$f' is required"]);
                    exit();
                }
            }
            $stmt = $pdo->prepare("
                INSERT INTO budgets (user_id, category_id, budget_limit, month, year)
                VALUES (?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE budget_limit = VALUES(budget_limit)
            ");
            $stmt->execute([
                $userId,
                (int)$input['category_id'],
                (float)$input['budget_limit'],
                (int)($input['month'] ?? date('n')),
                (int)($input['year']  ?? date('Y')),
            ]);
            http_response_code(201);
            echo json_encode(['success' => true, 'message' => 'Budget saved', 'id' => $pdo->lastInsertId()]);
            break;

        case 'PUT':
            $id = isset($_GET['id']) ? (int)$_GET['id'] : null;
            if (!$id) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'ID required']);
                exit();
            }
            $pdo->prepare("UPDATE budgets SET budget_limit=? WHERE id=? AND user_id=?")
                ->execute([(float)$input['budget_limit'], $id, $userId]);
            echo json_encode(['success' => true, 'message' => 'Budget updated']);
            break;

        case 'DELETE':
            $id = isset($_GET['id']) ? (int)$_GET['id'] : null;
            if (!$id) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'ID required']);
                exit();
            }
            $pdo->prepare("DELETE FROM budgets WHERE id=? AND user_id=?")->execute([$id, $userId]);
            echo json_encode(['success' => true, 'message' => 'Budget deleted']);
            break;

        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'DB Error: ' . $e->getMessage()]);
}
