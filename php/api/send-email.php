<?php
declare(strict_types=1);

/**
 * Contact form endpoint (Vite marketing site → /api/send-email.php).
 * 1) Inserts a draft reservation in MySQL (same table as the dashboard).
 * 2) Sends the notification email. If mail fails, the reservation row is removed.
 */
require_once __DIR__ . '/bootstrap-env.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit();
}

/**
 * @return PDO|null null only when connection fails (caller handles skip flag separately)
 */
function taxi_contact_pdo(): ?PDO
{
    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $port = getenv('DB_PORT') ?: '3306';
    $name = getenv('DB_DATABASE') ?: 'taxi_dispatch';
    $user = getenv('DB_USERNAME') ?: 'taxi';
    $pass = getenv('DB_PASSWORD') ?: '';
    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, $name);
    try {
        return new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (Throwable $e) {
        error_log('send-email.php DB: ' . $e->getMessage());

        return null;
    }
}

function taxi_ensure_reservation_extra_columns(PDO $pdo): void
{
    $db = (string) $pdo->query('SELECT DATABASE()')->fetchColumn();
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?'
    );
    $stmt->execute([$db, 'reservations', 'children_count']);
    if ((int) $stmt->fetchColumn() === 0) {
        $pdo->exec(
            'ALTER TABLE `reservations` ADD COLUMN `children_count` SMALLINT UNSIGNED NOT NULL DEFAULT 0 AFTER `passengers`'
        );
    }
    $stmt->execute([$db, 'reservations', 'baggage']);
    if ((int) $stmt->fetchColumn() === 0) {
        $pdo->exec(
            'ALTER TABLE `reservations` ADD COLUMN `baggage` VARCHAR(255) NOT NULL DEFAULT \'\' AFTER `children_count`'
        );
    }
    $stmt->execute([$db, 'reservations', 'flight_number']);
    if ((int) $stmt->fetchColumn() === 0) {
        $pdo->exec(
            'ALTER TABLE `reservations` ADD COLUMN `flight_number` VARCHAR(32) NOT NULL DEFAULT \'\' AFTER `dropoff_location`'
        );
    }
}

function taxi_substr_utf8(string $s, int $maxLen): string
{
    if (function_exists('mb_substr')) {
        return mb_substr($s, 0, $maxLen);
    }

    return substr($s, 0, $maxLen);
}

/** Y-m-d H:i:s for start (default tomorrow 08:00 if no / invalid date). */
function taxi_contact_reservation_start(string $dateCourse): string
{
    $fallback = date('Y-m-d', strtotime('+1 day')) . ' 08:00:00';
    $d = trim($dateCourse);
    if ($d === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) {
        return $fallback;
    }
    $ts = strtotime($d . ' 08:00:00');

    return $ts === false ? $fallback : date('Y-m-d H:i:s', $ts);
}

/**
 * @return array{0: positive-int, 1: string} [reservationId, startSql]
 */
function taxi_insert_contact_reservation(
    PDO $pdo,
    string $clientName,
    string $phone,
    string $pickup,
    string $dropoff,
    string $flightNumber,
    string $startSql,
    int $passengers,
    int $childrenCount,
    string $baggage
): array {
    taxi_ensure_reservation_extra_columns($pdo);
    $endTs = strtotime($startSql . ' +90 minutes');
    if ($endTs === false) {
        $endTs = strtotime($startSql) + 5400;
    }
    $endSql = date('Y-m-d H:i:s', $endTs);
    $stmt = $pdo->prepare(
        'INSERT INTO reservations
        (client_name, phone, pickup_location, dropoff_location, flight_number, `date`, end_at, status, price, passengers, children_count, baggage, driver_name)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)'
    );
    $stmt->execute([
        $clientName,
        $phone,
        $pickup,
        $dropoff,
        $flightNumber,
        $startSql,
        $endSql,
        'planned',
        '0.00',
        $passengers,
        $childrenCount,
        $baggage,
        'Non assigné',
    ]);
    $id = (int) $pdo->lastInsertId();
    if ($id <= 0) {
        throw new RuntimeException('Insert reservation failed (no id)');
    }

    return [$id, $startSql];
}

$input = file_get_contents('php://input');
$data = json_decode($input, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'JSON invalide']);
    exit();
}

$required = ['name'];
foreach ($required as $field) {
    if (empty($data[$field])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => "Le champ '$field' est requis"]);
        exit();
    }
}

$namePlain = trim(strip_tags((string) $data['name']));
$name = htmlspecialchars($namePlain, ENT_QUOTES, 'UTF-8');
$clientName = taxi_substr_utf8($namePlain, 190);
$email = isset($data['email']) ? filter_var((string) $data['email'], FILTER_SANITIZE_EMAIL) : '';
$phone = isset($data['phone']) ? htmlspecialchars(strip_tags((string) $data['phone'])) : '';
$serviceType = isset($data['serviceType']) ? htmlspecialchars(strip_tags((string) $data['serviceType'])) : '';
$pickupLocationRaw = isset($data['pickupLocation']) ? trim((string) $data['pickupLocation']) : '';
$dropoffLocationRaw = isset($data['dropoffLocation']) ? trim((string) $data['dropoffLocation']) : '';
$flightRaw = '';
if (isset($data['flightNumber']) && is_string($data['flightNumber'])) {
    $flightRaw = trim($data['flightNumber']);
} elseif (isset($data['flight_number']) && is_string($data['flight_number'])) {
    $flightRaw = trim($data['flight_number']);
}
$flightNumberDb = taxi_substr_utf8(trim(strip_tags($flightRaw)), 32);
$dateCourse = isset($data['dateCourse'])
    ? htmlspecialchars(strip_tags((string) $data['dateCourse']))
    : (isset($data['dateDepart']) ? htmlspecialchars(strip_tags((string) $data['dateDepart'])) : '');
$dateArriver = isset($data['dateArriver']) ? htmlspecialchars(strip_tags((string) $data['dateArriver'])) : '';
$dateArriver = preg_match('/^\d{2}:\d{2}$/', trim($dateArriver)) ? trim($dateArriver) : '';
$messagePlain = isset($data['message']) ? trim(strip_tags((string) $data['message'])) : '';
$adultsCount = 1;
if (isset($data['adultsCount']) && $data['adultsCount'] !== '' && is_numeric($data['adultsCount'])) {
    $adultsCount = max(1, min(50, (int) $data['adultsCount']));
}
$childrenCount = 0;
if (isset($data['childrenCount']) && $data['childrenCount'] !== '' && is_numeric($data['childrenCount'])) {
    $childrenCount = max(0, min(20, (int) $data['childrenCount']));
}
$baggage = isset($data['baggage']) ? htmlspecialchars(strip_tags((string) $data['baggage'])) : '';
if (strlen($baggage) > 255) {
    $baggage = substr($baggage, 0, 255);
}

if ($email && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Adresse email invalide']);
    exit();
}

$phoneDb = trim($phone);
if ($phoneDb === '') {
    $phoneDb = 'Non renseigné';
}
$phoneDb = taxi_substr_utf8($phoneDb, 64);

$pickupLocation = taxi_substr_utf8(trim(strip_tags($pickupLocationRaw)), 500);
$dropoffLocation = taxi_substr_utf8(trim(strip_tags($dropoffLocationRaw)), 500);

$pickupParts = [];
if ($serviceType !== '') {
    $pickupParts[] = $serviceType;
}
if ($flightNumberDb !== '') {
    $pickupParts[] = 'Vol ' . $flightNumberDb;
}
if ($dateCourse !== '') {
    $pickupParts[] = 'Course ' . $dateCourse;
}
$pickupMeta = implode(' · ', $pickupParts);
$pickup = $pickupLocation !== '' ? $pickupLocation : $pickupMeta;
if ($pickup === '') {
    $pickup = 'Demande via formulaire site';
}
$pickup = taxi_substr_utf8($pickup, 500);

$dropParts = [];
if ($dateArriver !== '') {
    $dropParts[] = 'Arrivée ' . $dateArriver;
}
if ($messagePlain !== '') {
    $dropParts[] = taxi_substr_utf8($messagePlain, 280);
}
$dropMeta = implode(' · ', $dropParts);
$dropoff = $dropoffLocation !== '' ? $dropoffLocation : $dropMeta;
if ($dropoff === '') {
    $dropoff = 'À confirmer avec le client';
}
$dropoff = taxi_substr_utf8($dropoff, 500);

$startSql = taxi_contact_reservation_start($dateCourse);

$reservationId = null;
$skipReservationDb = getenv('CONTACT_SKIP_RESERVATION_DB') === '1';
$pdo = null;
if (!$skipReservationDb) {
    $pdo = taxi_contact_pdo();
    if ($pdo === null) {
        http_response_code(503);
        echo json_encode([
            'success' => false,
            'message' => 'Service temporairement indisponible. Réessayez plus tard ou appelez-nous.',
        ]);
        exit();
    }
}
if ($pdo instanceof PDO) {
    try {
        [$reservationId] = taxi_insert_contact_reservation(
            $pdo,
            $clientName,
            $phoneDb,
            $pickup,
            $dropoff,
            $flightNumberDb,
            $startSql,
            $adultsCount,
            $childrenCount,
            $baggage
        );
    } catch (Throwable $e) {
        error_log('send-email.php reservation insert: ' . $e->getMessage());
        http_response_code(503);
        echo json_encode([
            'success' => false,
            'message' => 'Impossible d’enregistrer la demande pour le moment. Réessayez plus tard ou contactez-nous par téléphone.',
        ]);
        exit();
    }
}

$to = 'em.taxi.maroc@gmail.com';
$subject = $serviceType !== ''
    ? "Nouveau message de contact — $serviceType — EM Taxi Touristique"
    : 'Nouveau message de contact - EM Taxi Touristique';
$from = 'no-reply@em-taxi.ma';

$emailBody = "Nouveau message de contact reçu\n\n";
if ($reservationId !== null) {
    $emailBody .= "Réservation (tableau de bord) ID: $reservationId\n";
}
$emailBody .= "Nom: $name\n";
$emailBody .= "Email: $email\n";
if ($phone) {
    $emailBody .= "Téléphone: $phone\n";
}
if ($serviceType) {
    $emailBody .= "Type de service: $serviceType\n";
}
if ($pickupLocation !== '') {
    $emailBody .= "Prise en charge: $pickupLocation\n";
}
if ($dropoffLocation !== '') {
    $emailBody .= "Destination: $dropoffLocation\n";
}
if ($flightNumberDb !== '') {
    $emailBody .= 'Numéro de vol: ' . $flightNumberDb . "\n";
}
if ($dateCourse) {
    $emailBody .= "Date course: $dateCourse\n";
}
if ($dateArriver) {
    $emailBody .= "Heure d'arrivée: $dateArriver\n";
}
if ($adultsCount) {
    $emailBody .= "Adultes: $adultsCount\n";
}
if ($childrenCount > 0) {
    $emailBody .= "Nombre d'enfants: $childrenCount\n";
}
if ($baggage !== '') {
    $emailBody .= "Bagages: $baggage\n";
}
if ($messagePlain !== '') {
    $emailBody .= "\nMessage:\n$messagePlain\n";
}

$headers = "From: EM Taxi Site <$from>\r\n";
if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $headers .= "Reply-To: $name <$email>\r\n";
}
$headers .= "X-Mailer: PHP/" . phpversion() . "\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";

$success = @mail($to, $subject, $emailBody, $headers);

if ($success) {
    if ($reservationId !== null) {
        try {
            require_once __DIR__ . '/lib/WhatsAppReservationNotifier.php';
            $endTs = strtotime($startSql . ' +90 minutes');
            $endSql = $endTs === false ? date('Y-m-d H:i:s', strtotime($startSql) + 5400) : date('Y-m-d H:i:s', $endTs);
            \EmTaxi\Api\WhatsAppReservationNotifier::notifyCreated([
                'id' => $reservationId,
                'clientName' => $clientName,
                'phone' => $phoneDb,
                'pickupLocation' => $pickup,
                'dropoffLocation' => $dropoff,
                'flightNumber' => $flightNumberDb,
                'date' => $startSql,
                'end' => $endSql,
                'status' => 'planned',
                'price' => 0.0,
                'passengers' => $adultsCount,
                'childrenCount' => $childrenCount,
                'baggage' => $baggage !== '' ? strip_tags($baggage) : '',
                'driverName' => 'Non assigné',
            ]);
        } catch (\Throwable $e) {
            error_log('send-email.php WhatsApp: ' . $e->getMessage());
        }
    }
    http_response_code(200);
    $out = [
        'success' => true,
        'message' => 'Votre message a été envoyé avec succès!',
    ];
    if ($reservationId !== null) {
        $out['reservationId'] = $reservationId;
    }
    echo json_encode($out);
} else {
    if ($pdo instanceof PDO && $reservationId !== null) {
        try {
            $del = $pdo->prepare('DELETE FROM reservations WHERE id = ?');
            $del->execute([$reservationId]);
        } catch (Throwable $e) {
            error_log('send-email.php rollback delete: ' . $e->getMessage());
        }
    }
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Erreur lors de l\'envoi du message. Veuillez réessayer.',
    ]);
}
