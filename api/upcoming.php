<?php
/**
 * PesoSense - Upcoming Bills API  
 * Returns upcoming recurring expenses derived from the last 2 months of
 * transaction history
 *
 * GET /api/upcoming.php          - list upcoming bills for next ~30 days
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once '../includes/db.php';

session_start();
$userId = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : 1;
$pdo    = getDB();

try {
    // Step 1 – Find expense transactions from the last 60 days
    // that share a description with a transaction from the previous 60 days
    // (i.e., appear at least twice → likely recurring)
    $stmt = $pdo->prepare("
        SELECT
            t.description,
            c.name  AS category_name,
            c.icon,
            c.color,
            COUNT(*)                AS occurrences,
            AVG(t.amount)           AS avg_amount,
            MAX(t.transaction_date) AS last_date
        FROM transactions t
        LEFT JOIN categories c ON t.category_id = c.id
        WHERE t.user_id = ?
        AND t.type    = 'expense'
        AND t.transaction_date >= DATE_SUB(CURDATE(), INTERVAL 60 DAY)
        GROUP BY t.description, t.category_id
        HAVING occurrences >= 2
        ORDER BY last_date DESC
        LIMIT 10
    ");
    $stmt->execute([$userId]);
    $recurring = $stmt->fetchAll();

    // Step 2 – Also include upcoming allowances (expected_next_date in next 30 days)
    $allowStmt = $pdo->prepare("
        SELECT
            source      AS description,
            'income'    AS item_type,
            NULL        AS icon,
            '#16A34A'   AS color,
            amount,
            expected_next_date AS due_date
        FROM allowances
        WHERE user_id = ?
        AND expected_next_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
        ORDER BY expected_next_date ASC
    ");
    $allowStmt->execute([$userId]);
    $upcoming_income = $allowStmt->fetchAll();

    // Step 3 – Build the bill list from recurring expenses
    $bills = [];
    foreach ($recurring as $r) {
        // Estimate next occurrence: last_date + 30 days (monthly pattern)
        $lastDate = new DateTime($r['last_date']);
        $nextDate = clone $lastDate;
        $nextDate->modify('+30 days');

        // Only include if next date is within 45 days from today
        $today = new DateTime();
        $diff  = (int)$today->diff($nextDate)->days;
        if ($nextDate < $today) continue;
        if ($diff > 45) continue;

        $bills[] = [
            'description'   => $r['description'],
            'category_name' => $r['category_name'] ?? 'Expense',
            'icon'          => $r['icon']  ?? 'cash',
            'color'         => $r['color'] ?? '#888888',
            'amount'        => round((float)$r['avg_amount'], 2),
            'due_date'      => $nextDate->format('Y-m-d'),
            'days_until'    => $diff,
            'type'          => 'expense',
        ];
    }

    // Merge upcoming income
    foreach ($upcoming_income as $inc) {
        $due   = new DateTime($inc['due_date']);
        $today = new DateTime();
        $bills[] = [
            'description'   => $inc['description'],
            'category_name' => 'Allowance',
            'icon'          => 'cash-stack',
            'color'         => '#16A34A',
            'amount'        => (float)$inc['amount'],
            'due_date'      => $inc['due_date'],
            'days_until'    => (int)$today->diff($due)->days,
            'type'          => 'income',
        ];
    }

    // Sort by due_date ascending
    usort($bills, fn($a, $b) => $a['days_until'] - $b['days_until']);

    echo json_encode(['success' => true, 'data' => $bills, 'count' => count($bills)]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'DB Error: ' . $e->getMessage()]);
}
