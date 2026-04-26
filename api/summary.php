<?php
/**
 * PesoSense - Account Summary API  
 * Reads and refreshes the account_summary table from live transaction data.
 *
 * GET /api/summary.php                  - current month summary (auto-refreshed)
 * GET /api/summary.php?month=4&year=2025 - specific month
 * GET /api/summary.php?history=1        - last 6 months for charts
 * POST /api/summary.php                 - manually set opening_balance for a month
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once '../includes/db.php';

session_start();
$userId = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : 1;

$method = $_SERVER['REQUEST_METHOD'];
$input  = json_decode(file_get_contents('php://input'), true) ?? [];
$pdo    = getDB();

/**
 * Recompute income/expense totals from transactions and upsert into account_summary.
 */
function refreshSummary(PDO $pdo, int $userId, int $month, int $year): array {
    $stmt = $pdo->prepare("
        SELECT
            COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS total_income,
            COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS total_expense
        FROM transactions
        WHERE user_id = ?
        AND MONTH(transaction_date) = ?
        AND YEAR(transaction_date)  = ?
    ");
    $stmt->execute([$userId, $month, $year]);
    $totals = $stmt->fetch();

    // Get existing opening_balance (preserve if already set)
    $existing = $pdo->prepare("
        SELECT opening_balance FROM account_summary
        WHERE user_id=? AND month=? AND year=?
    ");
    $existing->execute([$userId, $month, $year]);
    $row = $existing->fetch();
    $opening = $row ? (float)$row['opening_balance'] : 0.00;

    $pdo->prepare("
        INSERT INTO account_summary (user_id, month, year, opening_balance, total_income, total_expense)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            total_income  = VALUES(total_income),
            total_expense = VALUES(total_expense)
    ")->execute([$userId, $month, $year, $opening, $totals['total_income'], $totals['total_expense']]);

    return [
        'user_id'         => $userId,
        'month'           => $month,
        'year'            => $year,
        'opening_balance' => $opening,
        'total_income'    => (float)$totals['total_income'],
        'total_expense'   => (float)$totals['total_expense'],
        'net_balance'     => (float)$totals['total_income'] - (float)$totals['total_expense'],
        'savings_rate'    => $totals['total_income'] > 0
            ? round((($totals['total_income'] - $totals['total_expense']) / $totals['total_income']) * 100, 1)
            : 0,
    ];
}

try {
    if ($method === 'GET') {
        $history = isset($_GET['history']);

        if ($history) {
            // Last 6 months for the reports line chart
            $months = [];
            for ($i = 5; $i >= 0; $i--) {
                $d = new DateTime("first day of -$i months");
                $months[] = refreshSummary($pdo, $userId, (int)$d->format('n'), (int)$d->format('Y'));
            }
            echo json_encode(['success' => true, 'data' => $months]);
        } else {
            $month = isset($_GET['month']) ? (int)$_GET['month'] : (int)date('n');
            $year  = isset($_GET['year'])  ? (int)$_GET['year']  : (int)date('Y');
            $data  = refreshSummary($pdo, $userId, $month, $year);
            echo json_encode(['success' => true, 'data' => $data]);
        }

    } elseif ($method === 'POST') {
        // Allow setting opening_balance for a given month
        $month   = (int)($input['month']   ?? date('n'));
        $year    = (int)($input['year']    ?? date('Y'));
        $opening = (float)($input['opening_balance'] ?? 0);

        $pdo->prepare("
            INSERT INTO account_summary (user_id, month, year, opening_balance, total_income, total_expense)
            VALUES (?, ?, ?, ?, 0, 0)
            ON DUPLICATE KEY UPDATE opening_balance = VALUES(opening_balance)
        ")->execute([$userId, $month, $year, $opening]);

        $data = refreshSummary($pdo, $userId, $month, $year);
        echo json_encode(['success' => true, 'message' => 'Opening balance saved', 'data' => $data]);

    } else {
        http_response_code(405);
        echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'DB Error: ' . $e->getMessage()]);
}
