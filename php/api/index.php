<?php
declare(strict_types=1);

/**
 * REST API entry — mount at /api (see ../.htaccess).
 *
 * Routes:
 *   POST   /api/login
 *   GET    /api/reservations
 *   POST   /api/reservations
 *   PUT    /api/reservations/{id}
 *   DELETE /api/reservations/{id}
 *   POST   /api/reservations/{id}/reminder-email  (rappel e-mail + navigateur)
 *   GET    /api/me
 *   PUT    /api/me
 *   GET    /api/settings
 *   PUT    /api/settings
 *   GET    /api/drivers
 *   POST   /api/drivers
 *   PUT    /api/drivers/{id}
 *   DELETE /api/drivers/{id}
 *   GET    /api/drivers/{id}/photo
 *   POST   /api/drivers/{id}/photo  (multipart field "photo")
 *   DELETE /api/drivers/{id}/photo
 *   GET    /api/organizations
 *   POST   /api/organizations
 *   PUT    /api/organizations/{id}
 *   DELETE /api/organizations/{id}
 *   GET    /api/organization-stats?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&organizationId= (omit or "internal" = own; else id)
 *   GET    /api/organization-stats-partners?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&organizationId= (optional: one partner id)
 */

require __DIR__ . '/bootstrap-env.php';
require dirname(__DIR__) . '/vendor/autoload.php';

use EmTaxi\Api\Db;
use EmTaxi\Api\DriverDto;
use EmTaxi\Api\DriverPhotoStore;
use EmTaxi\Api\DriverRepository;
use EmTaxi\Api\Http;
use EmTaxi\Api\JwtHelper;
use EmTaxi\Api\OrganizationDto;
use EmTaxi\Api\OrganizationRepository;
use EmTaxi\Api\ReservationDto;
use EmTaxi\Api\ReservationReminderMailer;
use EmTaxi\Api\ReservationRepository;
use EmTaxi\Api\Schema;
use EmTaxi\Api\SettingsRepository;
use EmTaxi\Api\UserRepository;
use EmTaxi\Api\Validators;
use EmTaxi\Api\WhatsAppReservationNotifier;

spl_autoload_register(static function (string $class): void {
    $prefix = 'EmTaxi\\Api\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $rel = substr($class, strlen($prefix));
    $path = __DIR__ . '/lib/' . str_replace('\\', '/', $rel) . '.php';
    if (is_file($path)) {
        require $path;
    }
});

Http::cors();

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

// Normalize: strip /api prefix (works for /api/login and /api/index.php/login on some hosts)
if (str_starts_with($uri, '/api')) {
    $path = substr($uri, 4) ?: '/';
} else {
    $path = $uri;
}
$path = '/' . trim($path, '/');

if ($path === '/' || $path === '/index.php') {
    Http::json(['name' => 'em-taxi-dispatch-api', 'ok' => true]);
}

// --- POST /login ---
if ($path === '/login' && $method === 'POST') {
    $body = Http::jsonBody();
    $email = Validators::nonEmpty((string) ($body['email'] ?? ''), 'email', 190);
    $password = (string) ($body['password'] ?? '');
    if ($password === '') {
        Http::jsonError('Password is required', 422, 'validation');
    }

    $pdo = Db::pdo();
    $stmt = $pdo->prepare('SELECT id, email, password, role FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([mb_strtolower($email)]);
    $user = $stmt->fetch();
    if ($user === false || !password_verify($password, (string) $user['password'])) {
        Http::jsonError('Invalid credentials', 401, 'invalid_credentials');
    }

    $token = JwtHelper::issue((int) $user['id'], (string) $user['email'], (string) $user['role']);
    Http::json([
        'token' => $token,
        'token_type' => 'Bearer',
        'expires_in' => JwtHelper::ttlSeconds(),
        'user' => [
            'id' => (int) $user['id'],
            'email' => $user['email'],
            'role' => $user['role'],
        ],
    ]);
}

// --- Authenticated routes ---
$claims = JwtHelper::verifyBearer(Http::authorizationHeader());
$pdo = Db::pdo();
Schema::ensureDriversTable($pdo);
Schema::ensureDriverPhotoColumn($pdo);
Schema::ensureDispatchSettingsTable($pdo);
Schema::ensureReservationExtraColumns($pdo);
Schema::ensureReservationEndAtNullable($pdo);
Schema::ensureReservationOrganizationId($pdo);
$userRepo = new UserRepository($pdo);
$driverRepo = new DriverRepository($pdo);
$orgRepo = new OrganizationRepository($pdo);
$resRepo = new ReservationRepository($pdo);
$settingsRepo = new SettingsRepository($pdo);

// --- GET /me ---
if ($path === '/me' && $method === 'GET') {
    $user = $userRepo->findById((int) $claims['sub']);
    if ($user === null) {
        Http::jsonError('User not found', 404, 'not_found');
    }
    Http::json([
        'data' => [
            'id' => $user['id'],
            'email' => $user['email'],
            'role' => $user['role'],
        ],
    ]);
}

// --- PUT /me ---
if ($path === '/me' && $method === 'PUT') {
    $b = Http::jsonBody();
    $current = (string) ($b['currentPassword'] ?? '');
    if ($current === '') {
        Http::jsonError('currentPassword is required', 422, 'validation');
    }
    $user = $userRepo->findById((int) $claims['sub']);
    if ($user === null || !password_verify($current, $user['password'])) {
        Http::jsonError('Invalid current password', 401, 'invalid_password');
    }

    $rawEmail = array_key_exists('email', $b) ? trim((string) $b['email']) : '';
    $rawPass = array_key_exists('newPassword', $b) ? (string) $b['newPassword'] : '';
    $hasEmail = $rawEmail !== '';
    $hasNewPw = trim($rawPass) !== '';
    if (!$hasEmail && !$hasNewPw) {
        Http::jsonError('Provide email and/or newPassword to update', 422, 'validation');
    }

    $setEmail = null;
    if ($hasEmail) {
        $setEmail = Validators::emailAddr($rawEmail);
        if ($setEmail === $user['email']) {
            $setEmail = null;
        } elseif ($userRepo->emailTakenByOther($setEmail, $user['id'])) {
            Http::jsonError('Email already in use', 422, 'validation');
        }
    }

    $setPassHash = null;
    if ($hasNewPw) {
        if (strlen($rawPass) < 8) {
            Http::jsonError('newPassword must be at least 8 characters', 422, 'validation');
        }
        $setPassHash = password_hash($rawPass, PASSWORD_DEFAULT);
    }

    if ($setEmail !== null || $setPassHash !== null) {
        $userRepo->updateCredentials($user['id'], $setEmail, $setPassHash);
    }

    $updated = $userRepo->findById($user['id']);
    if ($updated === null) {
        Http::jsonError('User not found', 404, 'not_found');
    }
    $token = JwtHelper::issue($updated['id'], $updated['email'], $updated['role']);
    Http::json([
        'data' => [
            'id' => $updated['id'],
            'email' => $updated['email'],
            'role' => $updated['role'],
        ],
        'token' => $token,
    ]);
}

// --- GET /settings ---
if ($path === '/settings' && $method === 'GET') {
    $row = $settingsRepo->getDispatchRow();
    Http::json([
        'data' => [
            'reservationReminderMinutes' => $row['reservation_reminder_minutes'],
        ],
    ]);
}

// --- PUT /settings ---
if ($path === '/settings' && $method === 'PUT') {
    $b = Http::jsonBody();
    if (!array_key_exists('reservationReminderMinutes', $b)) {
        Http::jsonError('reservationReminderMinutes is required', 422, 'validation');
    }
    $min = Validators::reminderMinutes($b['reservationReminderMinutes']);
    $settingsRepo->setReservationReminderMinutes($min);
    $row = $settingsRepo->getDispatchRow();
    Http::json([
        'data' => [
            'reservationReminderMinutes' => $row['reservation_reminder_minutes'],
        ],
    ]);
}

// --- GET /drivers ---
if ($path === '/drivers' && $method === 'GET') {
    try {
        $rows = array_map(static fn (array $r) => DriverDto::toWire($r), $driverRepo->all());
        Http::json(['data' => $rows]);
    } catch (\Throwable $e) {
        Http::jsonError('Could not load drivers', 500, 'drivers_fetch');
    }
}

// --- GET /drivers/{id}/photo ---
if (preg_match('#^/drivers/(\d+)/photo$#', $path, $m) && $method === 'GET') {
    $id = (int) $m[1];
    $row = $driverRepo->find($id);
    if ($row === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    $resolved = DriverPhotoStore::resolveExisting($id, isset($row['photo_filename']) ? (string) $row['photo_filename'] : null);
    if ($resolved === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    [$abs, $mime] = $resolved;
    Http::sendFile($abs, $mime);
}

// --- POST /drivers/{id}/photo ---
if (preg_match('#^/drivers/(\d+)/photo$#', $path, $m) && $method === 'POST') {
    $id = (int) $m[1];
    if ($driverRepo->find($id) === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    if (!isset($_FILES['photo']) || !is_array($_FILES['photo'])) {
        Http::jsonError('Missing multipart field "photo"', 422, 'validation');
    }
    /** @var array{tmp_name: mixed, error: int, size: int} $file */
    $file = $_FILES['photo'];
    if (is_array($file['tmp_name'])) {
        Http::jsonError('Upload a single image file', 422, 'validation');
    }
    DriverPhotoStore::saveUpload($id, $file, $driverRepo);
    $updated = $driverRepo->find($id);
    if ($updated === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    Http::json(DriverDto::toWire($updated));
}

// --- DELETE /drivers/{id}/photo ---
if (preg_match('#^/drivers/(\d+)/photo$#', $path, $m) && $method === 'DELETE') {
    $id = (int) $m[1];
    if ($driverRepo->find($id) === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    DriverPhotoStore::deleteAllForDriver($id);
    $driverRepo->setPhotoFilename($id, null);
    $updated = $driverRepo->find($id);
    if ($updated === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    Http::json(DriverDto::toWire($updated));
}

// --- POST /drivers ---
if ($path === '/drivers' && $method === 'POST') {
    $b = Http::jsonBody();
    $row = [
        'name' => Validators::nonEmpty((string) ($b['name'] ?? ''), 'name', 190),
        'phone' => Validators::nonEmpty((string) ($b['phone'] ?? ''), 'phone', 64),
        'vehicle' => Validators::shortOptional((string) ($b['vehicle'] ?? ''), 'vehicle', 190),
        'rating' => Validators::ratingValue($b['rating'] ?? 0),
        'notes' => Validators::notesOptional((string) ($b['notes'] ?? '')),
    ];
    $created = $driverRepo->create($row);
    Http::json(DriverDto::toWire($created), 201);
}

// --- PUT /drivers/{id} ---
if (preg_match('#^/drivers/(\d+)$#', $path, $m) && $method === 'PUT') {
    $id = (int) $m[1];
    if ($driverRepo->find($id) === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    $b = Http::jsonBody();
    $fields = [];
    if (array_key_exists('name', $b)) {
        $fields['name'] = Validators::nonEmpty((string) $b['name'], 'name', 190);
    }
    if (array_key_exists('phone', $b)) {
        $fields['phone'] = Validators::nonEmpty((string) $b['phone'], 'phone', 64);
    }
    if (array_key_exists('vehicle', $b)) {
        $fields['vehicle'] = Validators::shortOptional((string) $b['vehicle'], 'vehicle', 190);
    }
    if (array_key_exists('rating', $b)) {
        $fields['rating'] = Validators::ratingValue($b['rating']);
    }
    if (array_key_exists('notes', $b)) {
        $fields['notes'] = Validators::notesOptional((string) $b['notes']);
    }
    $updated = $driverRepo->update($id, $fields);
    if ($updated === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    Http::json(DriverDto::toWire($updated));
}

// --- DELETE /drivers/{id} ---
if (preg_match('#^/drivers/(\d+)$#', $path, $m) && $method === 'DELETE') {
    $id = (int) $m[1];
    if (!$driverRepo->delete($id)) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    http_response_code(204);
    exit;
}

// --- GET /organizations ---
if ($path === '/organizations' && $method === 'GET') {
    $rows = array_map(static fn (array $r) => OrganizationDto::toWire($r), $orgRepo->all());
    Http::json(['data' => $rows]);
}

// --- POST /organizations ---
if ($path === '/organizations' && $method === 'POST') {
    $b = Http::jsonBody();
    $created = $orgRepo->create(
        Validators::nonEmpty((string) ($b['name'] ?? ''), 'name', 190),
        Validators::notesOptional((string) ($b['notes'] ?? ''))
    );
    Http::json(OrganizationDto::toWire($created), 201);
}

// --- PUT /organizations/{id} ---
if (preg_match('#^/organizations/(\d+)$#', $path, $m) && $method === 'PUT') {
    $id = (int) $m[1];
    if ($orgRepo->find($id) === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    $b = Http::jsonBody();
    $fields = [];
    if (array_key_exists('name', $b)) {
        $fields['name'] = Validators::nonEmpty((string) $b['name'], 'name', 190);
    }
    if (array_key_exists('notes', $b)) {
        $fields['notes'] = Validators::notesOptional((string) $b['notes']);
    }
    $updated = $orgRepo->update($id, $fields);
    if ($updated === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    Http::json(OrganizationDto::toWire($updated));
}

// --- DELETE /organizations/{id} ---
if (preg_match('#^/organizations/(\d+)$#', $path, $m) && $method === 'DELETE') {
    $id = (int) $m[1];
    if (!$orgRepo->delete($id)) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    http_response_code(204);
    exit;
}

// --- GET /organization-stats ---
if ($path === '/organization-stats' && $method === 'GET') {
    $start = Validators::dateYmd((string) ($_GET['startDate'] ?? ''), 'startDate');
    $end = Validators::dateYmd((string) ($_GET['endDate'] ?? ''), 'endDate');
    if ($start > $end) {
        Http::jsonError('startDate must be on or before endDate', 422, 'validation');
    }
    $rawOrg = isset($_GET['organizationId']) ? trim((string) $_GET['organizationId']) : '';
    $orgFilter = null;
    if ($rawOrg !== '' && strtolower($rawOrg) !== 'internal') {
        if (!ctype_digit($rawOrg)) {
            Http::jsonError('Invalid company id', 422, 'validation');
        }
        $oid = (int) $rawOrg;
        if ($orgRepo->find($oid) === null) {
            Http::jsonError('Company not found', 404, 'not_found');
        }
        $orgFilter = $oid;
    }
    $stats = $orgRepo->reservationStats($orgFilter, $start, $end);
    $orgName = null;
    if ($orgFilter !== null) {
        $or = $orgRepo->find($orgFilter);
        $orgName = $or !== null ? (string) $or['name'] : null;
    }
    Http::json([
        'data' => [
            'startDate' => $start,
            'endDate' => $end,
            'scope' => $orgFilter === null ? 'internal' : 'partner',
            'organizationId' => $orgFilter,
            'organizationName' => $orgName,
            'reservationCount' => $stats['reservationCount'],
            'totalPrice' => $stats['totalPrice'],
        ],
    ]);
}

// --- GET /organization-stats-partners (dashboard: per-company partner totals for a date range)
if ($path === '/organization-stats-partners' && $method === 'GET') {
    $start = Validators::dateYmd((string) ($_GET['startDate'] ?? ''), 'startDate');
    $end = Validators::dateYmd((string) ($_GET['endDate'] ?? ''), 'endDate');
    if ($start > $end) {
        Http::jsonError('startDate must be on or before endDate', 422, 'validation');
    }
    $onlyId = null;
    $rawOnly = isset($_GET['organizationId']) ? trim((string) $_GET['organizationId']) : '';
    if ($rawOnly !== '') {
        if (!ctype_digit($rawOnly)) {
            Http::jsonError('Invalid company id', 422, 'validation');
        }
        $onlyId = (int) $rawOnly;
        if ($orgRepo->find($onlyId) === null) {
            Http::jsonError('Company not found', 404, 'not_found');
        }
    }
    $rows = $orgRepo->partnerStatsByOrganization($start, $end, $onlyId);
    $sumCount = 0;
    $sumPrice = 0.0;
    foreach ($rows as $row) {
        $sumCount += $row['reservationCount'];
        $sumPrice += $row['totalPrice'];
    }
    Http::json([
        'data' => [
            'startDate' => $start,
            'endDate' => $end,
            'rows' => $rows,
            'totals' => [
                'reservationCount' => $sumCount,
                'totalPrice' => $sumPrice,
            ],
        ],
    ]);
}

// --- POST /reservations/{id}/reminder-email (plain-text mail to logged-in user)
if (preg_match('#^/reservations/(\d+)/reminder-email$#', $path, $m) && $method === 'POST') {
    $id = (int) $m[1];
    $b = Http::jsonBody();
    $bodyMinutes = isset($b['reminderMinutes']) ? (int) $b['reminderMinutes'] : -1;
    $settings = $settingsRepo->getDispatchRow();
    $cfgMin = $settings['reservation_reminder_minutes'];
    if ($cfgMin <= 0) {
        Http::json(['sent' => false, 'skipped' => 'disabled']);
    }
    if ($bodyMinutes !== $cfgMin) {
        Http::jsonError('reminderMinutes must match dispatch settings', 422, 'validation');
    }
    $res = $resRepo->find($id);
    if ($res === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    $user = $userRepo->findById((int) $claims['sub']);
    if ($user === null) {
        Http::jsonError('User not found', 404, 'not_found');
    }
    $recipient = (string) $user['email'];
    if ($recipient === '' || !filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
        Http::jsonError('Your account has no valid email for reminders', 422, 'validation');
    }
    $result = ReservationReminderMailer::sendIfDue(
        $pdo,
        $id,
        $res,
        $cfgMin,
        $recipient
    );
    Http::json($result);
}

// --- GET /reservations ---
if ($path === '/reservations' && $method === 'GET') {
    $rows = array_map(static fn (array $r) => ReservationDto::toWire($r), $resRepo->all());
    Http::json(['data' => $rows]);
}

// --- POST /reservations ---
if ($path === '/reservations' && $method === 'POST') {
    $b = Http::jsonBody();
    $driverNameIn = Validators::nonEmpty((string) ($b['driverName'] ?? 'Non assigné'), 'driverName', 190);
    $driverIdOpt = array_key_exists('driverId', $b) ? Validators::optionalDriverId($b['driverId']) : null;
    $driverIdDb = null;
    $driverNameDb = $driverNameIn;
    if ($driverIdOpt !== null) {
        $drvRow = $driverRepo->find($driverIdOpt);
        if ($drvRow === null) {
            Http::jsonError('driverId not found', 422, 'validation');
        }
        $driverIdDb = $driverIdOpt;
        $driverNameDb = (string) $drvRow['name'];
    }
    $orgIdDb = null;
    if (array_key_exists('organizationId', $b)) {
        $orgOpt = Validators::optionalOrganizationId($b['organizationId']);
        if ($orgOpt !== null) {
            if ($orgRepo->find($orgOpt) === null) {
                Http::jsonError('Company not found', 422, 'validation');
            }
            $orgIdDb = $orgOpt;
        }
    }
    $row = [
        'client_name' => Validators::nonEmpty((string) ($b['clientName'] ?? ''), 'clientName', 190),
        'phone' => Validators::nonEmpty((string) ($b['phone'] ?? ''), 'phone', 64),
        'pickup_location' => Validators::nonEmpty((string) ($b['pickupLocation'] ?? ''), 'pickupLocation', 500),
        'dropoff_location' => Validators::nonEmpty((string) ($b['dropoffLocation'] ?? ''), 'dropoffLocation', 500),
        'flight_number' => Validators::shortOptional((string) ($b['flightNumber'] ?? ''), 'flightNumber', 32),
        'date' => Validators::datetime((string) ($b['date'] ?? ''), 'date'),
        'end_at' => Validators::datetimeOrNull($b['end'] ?? null, 'end'),
        'status' => Validators::status((string) ($b['status'] ?? 'planned')),
        'price' => Validators::money($b['price'] ?? 0),
        'passengers' => Validators::passengers($b['passengers'] ?? 1),
        'children_count' => Validators::childrenCount($b['childrenCount'] ?? 0),
        'baggage' => Validators::shortOptional((string) ($b['baggage'] ?? ''), 'baggage', 255),
        'driver_name' => $driverNameDb,
        'driver_id' => $driverIdDb,
        'organization_id' => $orgIdDb,
    ];
    $startTs = strtotime($row['date']);
    if ($startTs === false) {
        Http::jsonError('Invalid reservation start', 422, 'validation');
    }
    if ($row['end_at'] !== null) {
        $endTs = strtotime($row['end_at']);
        if ($endTs === false || $endTs <= $startTs) {
            $row['end_at'] = null;
        }
    }
    $created = $resRepo->create($row);
    try {
        WhatsAppReservationNotifier::notifyCreated($created);
    } catch (\Throwable $e) {
        error_log('WhatsAppReservationNotifier: ' . $e->getMessage());
    }
    Http::json(ReservationDto::toWire($created), 201);
}

// --- PUT /reservations/{id} ---
if (preg_match('#^/reservations/(\d+)$#', $path, $m) && $method === 'PUT') {
    $id = (int) $m[1];
    $existing = $resRepo->find($id);
    if ($existing === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    $b = Http::jsonBody();
    $fields = [];

    $map = [
        'clientName' => 'client_name',
        'phone' => 'phone',
        'pickupLocation' => 'pickup_location',
        'dropoffLocation' => 'dropoff_location',
        'flightNumber' => 'flight_number',
        'date' => 'date',
        'end' => 'end_at',
        'status' => 'status',
        'price' => 'price',
        'passengers' => 'passengers',
        'childrenCount' => 'children_count',
        'baggage' => 'baggage',
        'driverName' => 'driver_name',
    ];

    foreach ($map as $jsonKey => $dbKey) {
        if (!array_key_exists($jsonKey, $b)) {
            continue;
        }
        $val = $b[$jsonKey];
        $fields[$dbKey] = match ($dbKey) {
            'client_name' => Validators::nonEmpty((string) $val, 'clientName', 190),
            'phone' => Validators::nonEmpty((string) $val, 'phone', 64),
            'pickup_location' => Validators::nonEmpty((string) $val, 'pickupLocation', 500),
            'dropoff_location' => Validators::nonEmpty((string) $val, 'dropoffLocation', 500),
            'flight_number' => Validators::shortOptional((string) $val, 'flightNumber', 32),
            'date' => Validators::datetime((string) $val, 'date'),
            'end_at' => Validators::datetimeOrNull($val, 'end'),
            'status' => Validators::status((string) $val),
            'price' => Validators::money($val),
            'passengers' => Validators::passengers($val),
            'children_count' => Validators::childrenCount($val),
            'baggage' => Validators::shortOptional((string) $val, 'baggage', 255),
            'driver_name' => Validators::nonEmpty((string) $val, 'driverName', 190),
        };
    }

    if (array_key_exists('driverId', $b)) {
        $did = Validators::optionalDriverId($b['driverId']);
        if ($did !== null) {
            $drvRow = $driverRepo->find($did);
            if ($drvRow === null) {
                Http::jsonError('driverId not found', 422, 'validation');
            }
            $fields['driver_id'] = $did;
            $fields['driver_name'] = (string) $drvRow['name'];
        } else {
            $fields['driver_id'] = null;
        }
    }

    if (array_key_exists('organizationId', $b)) {
        $oid = Validators::optionalOrganizationId($b['organizationId']);
        if ($oid !== null) {
            if ($orgRepo->find($oid) === null) {
                Http::jsonError('Company not found', 422, 'validation');
            }
            $fields['organization_id'] = $oid;
        } else {
            $fields['organization_id'] = null;
        }
    }

    $startStr = isset($fields['date']) ? (string) $fields['date'] : (string) $existing['date'];
    if (array_key_exists('end_at', $fields)) {
        $endStr = $fields['end_at'] === null || $fields['end_at'] === ''
            ? null
            : (string) $fields['end_at'];
    } else {
        $er = $existing['end'] ?? null;
        $endStr = $er !== null && (string) $er !== '' ? (string) $er : null;
    }
    $startTs = strtotime($startStr);
    if ($startTs === false) {
        Http::jsonError('Invalid reservation start', 422, 'validation');
    }
    if ($endStr !== null && $endStr !== '') {
        $endTs = strtotime($endStr);
        if ($endTs === false || $endTs <= $startTs) {
            $endStr = null;
            $fields['end_at'] = null;
        }
    }

    $updated = $resRepo->update($id, $fields);
    if ($updated === null) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    Http::json(ReservationDto::toWire($updated));
}

// --- DELETE /reservations/{id} ---
if (preg_match('#^/reservations/(\d+)$#', $path, $m) && $method === 'DELETE') {
    $id = (int) $m[1];
    if (!$resRepo->delete($id)) {
        Http::jsonError('Not found', 404, 'not_found');
    }
    http_response_code(204);
    exit;
}

Http::jsonError('Not found', 404, 'not_found');
