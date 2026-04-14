<?php
declare(strict_types=1);

// DocumentRoot has no SPA; API lives under /api (see .htaccess).
header('Location: /api/', true, 302);
exit;
