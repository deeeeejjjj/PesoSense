<?php
/**
 * PesoSense - Allowances API  (NEW)
 * Manages recurring/one-time allowance sources per user.
 *
 * GET    /api/allowances.php          - list all allowances for current user
 * GET    /api/allowances.php?id=1     - single allowance
 * POST   /api/allowances.php          - create
 * PUT    /api/allowances.php?id=1     - update
 * DELETE /api/allowances.php?id=1     - delete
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
            $id = isset($_GET['id']) ? (int)$_GET['id'] : null;

            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM allowances WHERE id = ? AND user_id = ?");
                $stmt->execute([$id, $userId]);
                echo json_encode(['success' => true, 'data' => $stmt->fetch() ?: null]);
                break;
            }

            $stmt = $pdo->prepare("
                SELECT * FROM allowances
                WHERE user_id = ?
                ORDER BY received_date DESC
            ");
            $stmt->execute([$userId]);
            $rows = $stmt->fetchAll();

            // Totals by frequency
            $weekly  = array_sum(array_column(array_filter($rows, fn($r) => $r['frequency'] === 'weekly'),  'amount'));
            $monthly = array_sum(array_column(array_filter($rows, fn($r) => $r['frequency'] === 'monthly'), 'amount'));
            $oneTime = array_sum(array_column(array_filter($rows, fn($r) => $r['frequency'] === 'one-time'),'amount'));

            echo json_encode([
                'success' => true,
                'data'    => $rows,
                'summary' => [
                    'weekly_total'   => $weekly,
                    'monthly_total'  => $monthly,
                    'one_time_total' => $oneTime,
                    'count'          => count($rows),
                ],
            ]);
            break;

        // ── POST ──────────────────────────────────────────────────────────
        case 'POST':
            $required = ['source', 'amount', 'received_date'];
            foreach ($required as $f) {
                if (empty($input[$f])) {
                    http_response_code(400);
                    echo json_encode(['success' => false, 'message' => "Field '$f' is required"]);
                    exit();
                }
            }
            $freq = $input['frequency'] ?? 'monthly';
            if (!in_array($freq, ['weekly', 'monthly', 'one-time'])) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'frequency must be weekly, monthly, or one-time']);
                exit();
            }

            $stmt = $pdo->prepare("
                INSERT INTO allowances (user_id, source, amount, frequency, received_date, expected_next_date, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $userId,
                htmlspecialchars($input['source']),
                (float)$input['amount'],
                $freq,
                $input['received_date'],
                $input['expected_next_date'] ?? null,
                htmlspecialchars($input['notes'] ?? ''),
            ]);
            http_response_code(201);
            echo json_encode(['success' => true, 'message' => 'Allowance saved', 'id' => $pdo->lastInsertId()]);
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
                UPDATE allowances
                SET source=?, amount=?, frequency=?, received_date=?, expected_next_date=?, notes=?
                WHERE id=? AND user_id=?
            ");
            $stmt->execute([
                htmlspecialchars($input['source']),
                (float)$input['amount'],
                $input['frequency'] ?? 'monthly',
                $input['received_date'],
                $input['expected_next_date'] ?? null,
                htmlspecialchars($input['notes'] ?? ''),
                $id,
                $userId,
            ]);
            echo json_encode(['success' => true, 'message' => 'Allowance updated']);
            break;

        // ── DELETE ────────────────────────────────────────────────────────
        case 'DELETE':
            $id = isset($_GET['id']) ? (int)$_GET['id'] : null;
            if (!$id) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'ID required']);
                exit();
            }
            $pdo->prepare("DELETE FROM allowances WHERE id=? AND user_id=?")->execute([$id, $userId]);
            echo json_encode(['success' => true, 'message' => 'Allowance deleted']);
            break;

        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'DB Error: ' . $e->getMessage()]);
}
