<?php
/**
 * PesoSense - Auth API  
 *
 * POST /api/auth.php?action=login    { username, password }
 * POST /api/auth.php?action=signup   { username, email, password, full_name, course?, year_level?, boarding_house? }
 * POST /api/auth.php?action=logout
 * GET  /api/auth.php?action=me       - return session user info
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once '../includes/db.php';

session_start();

$action = $_GET['action'] ?? '';
$input  = json_decode(file_get_contents('php://input'), true) ?? [];
$pdo    = getDB();

try {
    switch ($action) {

        // ── LOGIN ─────────────────────────────────────────────────────────
        case 'login':
            $identifier = trim($input['username'] ?? '');
            $password   = $input['password'] ?? '';

            if (!$identifier || !$password) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Username and password are required.']);
                exit();
            }

            $stmt = $pdo->prepare("
                SELECT id, username, email, password_hash, full_name,
                       course, year_level, boarding_house
                FROM users
                WHERE username = ? OR email = ?
                LIMIT 1
            ");
            $stmt->execute([$identifier, $identifier]);
            $user = $stmt->fetch();

            if (!$user || !password_verify($password, $user['password_hash'])) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Incorrect username or password.']);
                exit();
            }

            // Store in session
            $_SESSION['user_id']  = $user['id'];
            $_SESSION['username'] = $user['username'];

            unset($user['password_hash']);
            echo json_encode(['success' => true, 'message' => 'Logged in', 'user' => $user]);
            break;

        // ── SIGNUP ────────────────────────────────────────────────────────
        case 'signup':
            $username  = trim($input['username']  ?? '');
            $email     = trim($input['email']     ?? '');
            $password  = $input['password']       ?? '';
            $fullName  = trim($input['full_name'] ?? $input['name'] ?? '');

            if (!$username || !$email || !$password || !$fullName) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'username, email, password, and full_name are required.']);
                exit();
            }
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Invalid email address.']);
                exit();
            }
            if (strlen($password) < 6) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Password must be at least 6 characters.']);
                exit();
            }

            // Check duplicates
            $check = $pdo->prepare("SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1");
            $check->execute([$username, $email]);
            if ($check->fetch()) {
                http_response_code(409);
                echo json_encode(['success' => false, 'message' => 'Username or email already in use.']);
                exit();
            }

            $hash = password_hash($password, PASSWORD_BCRYPT);
            $stmt = $pdo->prepare("
                INSERT INTO users (username, email, password_hash, full_name, course, year_level, boarding_house)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $username,
                $email,
                $hash,
                $fullName,
                $input['course']         ?? '',
                $input['year_level']     ?? $input['year'] ?? '',
                $input['boarding_house'] ?? $input['dorm'] ?? '',
            ]);
            $newId = (int)$pdo->lastInsertId();

            $_SESSION['user_id']  = $newId;
            $_SESSION['username'] = $username;

            $user = [
                'id'             => $newId,
                'username'       => $username,
                'email'          => $email,
                'full_name'      => $fullName,
                'course'         => $input['course']         ?? '',
                'year_level'     => $input['year_level']     ?? $input['year'] ?? '',
                'boarding_house' => $input['boarding_house'] ?? $input['dorm'] ?? '',
            ];
            http_response_code(201);
            echo json_encode(['success' => true, 'message' => 'Account created', 'user' => $user]);
            break;

        // ── LOGOUT ────────────────────────────────────────────────────────
        case 'logout':
            $_SESSION = [];
            session_destroy();
            echo json_encode(['success' => true, 'message' => 'Logged out']);
            break;

        // ── ME (session check) ────────────────────────────────────────────
        case 'me':
            if (empty($_SESSION['user_id'])) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Not logged in']);
                exit();
            }
            $stmt = $pdo->prepare("
                SELECT id, username, email, full_name, course, year_level, boarding_house
                FROM users WHERE id = ?
            ");
            $stmt->execute([$_SESSION['user_id']]);
            $user = $stmt->fetch();
            echo json_encode(['success' => true, 'user' => $user]);
            break;

        default:
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Unknown action. Use login, signup, logout, or me.']);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'DB Error: ' . $e->getMessage()]);
}
