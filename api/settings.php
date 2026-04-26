<?php
/**
 * PesoSense - Settings API  (NEW)
 * Persists user profile settings (name, course, year, dorm) to the users table
 *
 * GET  /api/settings.php    - fetch current user's settings
 * PUT  /api/settings.php    - update settings
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once '../includes/db.php';

session_start();
$userId = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : 1;

$method = $_SERVER['REQUEST_METHOD'];
$input  = json_decode(file_get_contents('php://input'), true) ?? [];
$pdo    = getDB();

try {
    if ($method === 'GET') {
        $stmt = $pdo->prepare("
            SELECT username, email, full_name, course, year_level, boarding_house, current_balance
            FROM users WHERE id = ?
        ");
        $stmt->execute([$userId]);
        $user = $stmt->fetch();
        if (!$user) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'User not found']);
            exit();
        }
        echo json_encode(['success' => true, 'data' => $user]);

    } elseif ($method === 'PUT') {
        $allowed = ['full_name', 'course', 'year_level', 'boarding_house'];
        $sets    = [];
        $params  = [];

        foreach ($allowed as $field) {
            if (isset($input[$field])) {
                $sets[]   = "$field = ?";
                $params[] = htmlspecialchars(trim($input[$field]));
            }
        }

        // Allow email update (with duplicate check)
        if (!empty($input['email'])) {
            if (!filter_var($input['email'], FILTER_VALIDATE_EMAIL)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Invalid email address.']);
                exit();
            }
            $dup = $pdo->prepare("SELECT id FROM users WHERE email=? AND id != ?");
            $dup->execute([$input['email'], $userId]);
            if ($dup->fetch()) {
                http_response_code(409);
                echo json_encode(['success' => false, 'message' => 'Email already in use by another account.']);
                exit();
            }
            $sets[]   = "email = ?";
            $params[] = $input['email'];
        }

        // Allow password change
        if (!empty($input['new_password'])) {
            if (strlen($input['new_password']) < 6) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'New password must be at least 6 characters.']);
                exit();
            }
            // Verify current password first
            $pwCheck = $pdo->prepare("SELECT password_hash FROM users WHERE id=?");
            $pwCheck->execute([$userId]);
            $row = $pwCheck->fetch();
            if (!$row || !password_verify($input['current_password'] ?? '', $row['password_hash'])) {
                http_response_code(403);
                echo json_encode(['success' => false, 'message' => 'Current password is incorrect.']);
                exit();
            }
            $sets[]   = "password_hash = ?";
            $params[] = password_hash($input['new_password'], PASSWORD_BCRYPT);
        }

        if (empty($sets)) {
            echo json_encode(['success' => false, 'message' => 'No fields to update.']);
            exit();
        }

        $params[] = $userId;
        $pdo->prepare("UPDATE users SET " . implode(', ', $sets) . " WHERE id=?")
            ->execute($params);

        // Return updated record
        $stmt = $pdo->prepare("
            SELECT username, email, full_name, course, year_level, boarding_house
            FROM users WHERE id = ?
        ");
        $stmt->execute([$userId]);
        echo json_encode(['success' => true, 'message' => 'Settings saved', 'data' => $stmt->fetch()]);

    } else {
        http_response_code(405);
        echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'DB Error: ' . $e->getMessage()]);
}
