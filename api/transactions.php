<?php
/**
 * PesoSense - Transactions API 
 * 
 * GET    /api/transactions.php            - list (filters: type, category, month, year, limit)
 * GET    /api/transactions.php?id=1       - single record
 * POST   /api/transactions.php            - create
 * PUT    /api/transactions.php?id=1       - update
 * DELETE /api/transactions.php?id=1       - delete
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

        // ── GET ───────────────────────────────────────────────────────────
        case 'GET':
            $id    = isset($_GET['id'])       ? (int)$_GET['id']       : null;
            $type  = $_GET['type']            ?? null;
            $catId = isset($_GET['category']) ? (int)$_GET['category'] : null;
            $month = isset($_GET['month'])    ? (int)$_GET['month']    : null;
            $year  = isset($_GET['year'])     ? (int)$_GET['year']     : null;
            $limit = isset($_GET['limit'])    ? (int)$_GET['limit']    : 100;

            // Single record
            if ($id) {
                $stmt = $pdo->prepare("
                    SELECT t.*, c.name AS category_name, c.icon, c.color
                    FROM transactions t
                    LEFT JOIN categories c ON t.category_id = c.id
                    WHERE t.id = ? AND t.user_id = ?
                ");
                $stmt->execute([$id, $userId]);
                echo json_encode(['success' => true, 'data' => $stmt->fetch() ?: null]);
                break;
            }

            // List with optional filters
            $sql    = "SELECT t.*, c.name AS category_name, c.icon, c.color, c.type AS cat_type
                        FROM transactions t
                        LEFT JOIN categories c ON t.category_id = c.id
                        WHERE t.user_id = ?";
            $params = [$userId];

            if ($type)  { $sql .= " AND t.type = ?";                    $params[] = $type; }
            if ($catId) { $sql .= " AND t.category_id = ?";             $params[] = $catId; }
            if ($month) { $sql .= " AND MONTH(t.transaction_date) = ?"; $params[] = $month; }
            if ($year)  { $sql .= " AND YEAR(t.transaction_date) = ?";  $params[] = $year; }

            $sql .= " ORDER BY t.transaction_date DESC, t.created_at DESC LIMIT ?";
            $params[] = $limit;

            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            $rows = $stmt->fetchAll();

            // Summary — uses the SAME filters so totals match the list
            $smSql    = "SELECT
                            SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) AS total_income,
                            SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS total_expense,
                            COUNT(*) AS total_count
                            FROM transactions
                            WHERE user_id = ?";
            $smParams = [$userId];
            if ($type)  { $smSql .= " AND type = ?";                    $smParams[] = $type; }
            if ($catId) { $smSql .= " AND category_id = ?";             $smParams[] = $catId; }
            if ($month) { $smSql .= " AND MONTH(transaction_date) = ?"; $smParams[] = $month; }
            if ($year)  { $smSql .= " AND YEAR(transaction_date) = ?";  $smParams[] = $year; }

            $smStmt = $pdo->prepare($smSql);
            $smStmt->execute($smParams);

            echo json_encode([
                'success' => true,
                'data'    => $rows,
                'summary' => $smStmt->fetch(),
                'count'   => count($rows),
            ]);
            break;

        // ── POST ──────────────────────────────────────────────────────────
        case 'POST':
            $required = ['type', 'description', 'amount', 'transaction_date'];
            foreach ($required as $f) {
                if (empty($input[$f])) {
                    http_response_code(400);
                    echo json_encode(['success' => false, 'message' => "Field '$f' is required"]);
                    exit();
                }
            }
            if (!in_array($input['type'], ['income', 'expense'])) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'type must be income or expense']);
                exit();
            }

            $stmt = $pdo->prepare("
                INSERT INTO transactions (user_id, type, category_id, description, amount, transaction_date, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $userId,
                $input['type'],
                !empty($input['category_id']) ? (int)$input['category_id'] : null,
                htmlspecialchars($input['description']),
                (float)$input['amount'],
                $input['transaction_date'],
                htmlspecialchars($input['notes'] ?? ''),
            ]);
            http_response_code(201);
            echo json_encode(['success' => true, 'message' => 'Transaction recorded', 'id' => $pdo->lastInsertId()]);
            break;

        // ── PUT ───────────────────────────────────────────────────────────
        case 'PUT':
            $id = isset($_GET['id']) ? (int)$_GET['id'] : null;
            if (!$id) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'ID required']);
                exit();
            }
            $stmt = $pdo->prepare("
                UPDATE transactions
                SET type=?, category_id=?, description=?, amount=?, transaction_date=?, notes=?
                WHERE id=? AND user_id=?
            ");
            $stmt->execute([
                $input['type'],
                !empty($input['category_id']) ? (int)$input['category_id'] : null,
                htmlspecialchars($input['description']),
                (float)$input['amount'],
                $input['transaction_date'],
                htmlspecialchars($input['notes'] ?? ''),
                $id,
                $userId,
            ]);
            echo json_encode(['success' => true, 'message' => 'Transaction updated']);
            break;

        // ── DELETE ────────────────────────────────────────────────────────
        case 'DELETE':
            $id = isset($_GET['id']) ? (int)$_GET['id'] : null;
            if (!$id) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'ID required']);
                exit();
            }
            $pdo->prepare("DELETE FROM transactions WHERE id=? AND user_id=?")->execute([$id, $userId]);
            echo json_encode(['success' => true, 'message' => 'Transaction deleted']);
            break;

        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'DB Error: ' . $e->getMessage()]);
}
