<?php
declare(strict_types=1);

/*
 * Размещение: DigitalOcean / Hetzner, управление и деплой через Ploi;
 * DNS, CDN, SSL и защита через Cloudflare; также обычный PHP-хостинг Hostinger.
 * Нужен PHP 7.4+ (рекомендуется поддерживаемая версия PHP 8.x), JSON и OpenSSL для SMTP TLS.
 * Получатель ВСЕГДА берётся из email в config/config.js, не из данных посетителя.
 *
 * Без SMTP используется настроенная хостером функция mail(). На VPS её нужно настроить.
 * Для SMTP заполните массив ниже ИЛИ передайте PHP-FPM переменные CONTACT_SMTP_HOST,
 * CONTACT_SMTP_PORT, CONTACT_SMTP_ENCRYPTION (tls = STARTTLS, ssl = TLS сразу),
 * CONTACT_SMTP_USERNAME, CONTACT_SMTP_PASSWORD. CONTACT_FROM_EMAIL переопределяет
 * form.fromEmail из JS. Пароли в публичный config.js не добавлять!
 * Файл .env сам по себе не читается: переменные должны быть доступны через getenv() в PHP.
 * На хостинге без управления окружением можно заполнить этот существующий PHP-файл.
 *
 * DigitalOcean блокирует исходящие 25/465/587: нужен разрешённый порт вашего SMTP-провайдера
 * (например, 2525, если он поддерживается провайдером) или настроенный локальный relay.
 * Hetzner Cloud по умолчанию блокирует 25/465; для внешнего SMTP обычно используют 587.
 * Уточните актуальные сетевые ограничения у хостера. Отправитель должен быть разрешён
 * почтовым провайдером; настройте SPF/DKIM/DMARC в DNS. Cloudflare не отправляет эти письма:
 * почтовые DNS-записи не проксировать, contact.php исключить из правил кеширования.
 * После деплоя проверить письмо в реальном ящике: ответ 200 означает принятие транспортом,
 * а не подтверждение попадания во «Входящие».
 */
$smtpSettings = [
    'host' => '',
    'port' => 587,
    'encryption' => 'tls',
    'username' => '',
    'password' => '',
];

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');

function finish(int $status): void {
    http_response_code($status);
    echo json_encode(['ok' => $status === 200]);
    exit;
}

function setting(string $name, string $fallback): string {
    $value = getenv($name);
    return $value === false ? $fallback : $value;
}

function validEmail($value): bool {
    return is_string($value) && strlen($value) <= 254
        && !preg_match('/[\x00-\x20\x7f]/', $value)
        && filter_var($value, FILTER_VALIDATE_EMAIL) !== false;
}

function field(string $key, int $max, bool $multiline = false): string {
    $value = $_POST[$key] ?? '';
    if (!is_string($value) || strlen($value) > $max * 4 || preg_match('//u', $value) !== 1) finish(422);
    $controls = $multiline ? '/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/' : '/[\x00-\x1f\x7f]/';
    if (preg_match($controls, $value) || preg_match_all('/./us', $value) > $max) finish(422);
    $value = trim($value);
    if ($value === '') finish(422);
    return $value;
}

// RFC 2047, включая кириллицу; не требует расширения mbstring.
function encodedSubject(string $value): string {
    $words = [];
    $chunk = '';
    foreach (preg_split('//u', $value, -1, PREG_SPLIT_NO_EMPTY) as $character) {
        if (strlen($chunk . $character) > 42) {
            $words[] = '=?UTF-8?B?' . base64_encode($chunk) . '?=';
            $chunk = '';
        }
        $chunk .= $character;
    }
    $words[] = '=?UTF-8?B?' . base64_encode($chunk) . '?=';
    return implode("\r\n ", $words);
}

function sendSmtp(array $smtp, string $from, string $to, string $subject, array $headers, string $body): void {
    $host = $smtp['host'];
    $port = filter_var($smtp['port'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 65535]]);
    $encryption = strtolower($smtp['encryption']);
    if (!preg_match('/\A[a-z0-9][a-z0-9.-]*\z/i', $host) || !$port
        || !in_array($encryption, ['tls', 'ssl', 'none'], true)) {
        throw new RuntimeException('Invalid SMTP host, port or encryption.');
    }
    if (($smtp['username'] === '') !== ($smtp['password'] === '')) {
        throw new RuntimeException('SMTP username and password must both be configured.');
    }
    // none допускается только для доверенного локального relay, без передачи пароля.
    if ($encryption === 'none' && ($smtp['username'] !== '' || !in_array($host, ['localhost', '127.0.0.1'], true))) {
        throw new RuntimeException('Unencrypted SMTP is only allowed for a local relay without authentication.');
    }
    if ($encryption !== 'none' && !extension_loaded('openssl')) {
        throw new RuntimeException('SMTP TLS requires OpenSSL.');
    }
    $context = stream_context_create(['ssl' => [
        'verify_peer' => true, 'verify_peer_name' => true,
        'allow_self_signed' => false, 'peer_name' => $host,
    ]]);
    $deadline = microtime(true) + 20;
    $stream = @stream_socket_client(($encryption === 'ssl' ? 'ssl' : 'tcp') . '://' . $host . ':' . $port,
        $errno, $error, 5, STREAM_CLIENT_CONNECT, $context);
    if ($stream === false) throw new RuntimeException('SMTP connection failed. Check host, port and network access.');

    try {
        $timeout = static function () use ($stream, $deadline): void {
            $remaining = min(5.0, $deadline - microtime(true));
            if ($remaining <= 0) throw new RuntimeException('SMTP deadline exceeded.');
            stream_set_timeout($stream, (int) $remaining, (int) (($remaining - (int) $remaining) * 1000000));
        };
        $write = static function (string $data) use ($stream, $timeout): void {
            while ($data !== '') {
                $timeout();
                $length = @fwrite($stream, $data);
                if ($length === false || $length === 0) throw new RuntimeException('SMTP write failed.');
                $data = substr($data, $length);
            }
        };
        $read = static function (array $expected) use ($stream, $timeout): string {
            $response = '';
            $code = null;
            for ($i = 0; $i < 100; $i++) {
                $timeout();
                $line = @fgets($stream, 1024);
                if ($line === false || !preg_match('/\A(\d{3})([ -])[^\r\n]*\r?\n\z/', $line, $match)) {
                    throw new RuntimeException('Invalid or timed out SMTP response.');
                }
                if ($code !== null && $code !== (int) $match[1]) throw new RuntimeException('Inconsistent SMTP response.');
                $code = (int) $match[1];
                $response .= $line;
                if ($match[2] === ' ') {
                    if (!in_array($code, $expected, true)) throw new RuntimeException('SMTP rejected a command (code ' . $code . ').');
                    return $response;
                }
            }
            throw new RuntimeException('SMTP response too long.');
        };
        $command = static function (string $data, array $expected) use ($write, $read): string {
            $write($data . "\r\n");
            return $read($expected);
        };
        $read([220]);
        $domain = substr(strrchr($from, '@'), 1);
        $capabilities = $command('EHLO ' . $domain, [250]);
        if ($encryption === 'tls') {
            if (!preg_match('/^250[ -]STARTTLS\b/im', $capabilities)) throw new RuntimeException('SMTP server does not offer STARTTLS.');
            $command('STARTTLS', [220]);
            $timeout();
            if (@stream_socket_enable_crypto($stream, true, STREAM_CRYPTO_METHOD_TLS_CLIENT) !== true) {
                throw new RuntimeException('SMTP TLS handshake or certificate verification failed.');
            }
            $capabilities = $command('EHLO ' . $domain, [250]);
        }
        if ($smtp['username'] !== '') {
            if (preg_match('/^250[ -]AUTH[^\r\n]*\bPLAIN\b/im', $capabilities)) {
                $payload = base64_encode("\0" . $smtp['username'] . "\0" . $smtp['password']);
                $write('AUTH PLAIN ' . $payload . "\r\n");
                $response = $read([235, 334]);
                if (substr($response, 0, 3) === '334') $command($payload, [235]);
            } elseif (preg_match('/^250[ -]AUTH[^\r\n]*\bLOGIN\b/im', $capabilities)) {
                $command('AUTH LOGIN', [334]);
                $command(base64_encode($smtp['username']), [334]);
                $command(base64_encode($smtp['password']), [235]);
            } else {
                throw new RuntimeException('SMTP server does not offer supported authentication.');
            }
        }
        $command('MAIL FROM:<' . $from . '>', [250]);
        $command('RCPT TO:<' . $to . '>', [250, 251]);
        $command('DATA', [354]);
        $data = 'To: ' . $to . "\r\nSubject: " . $subject . "\r\n" . implode("\r\n", $headers) . "\r\n\r\n" . $body;
        $write(preg_replace('/^\./m', '..', $data) . ".\r\n");
        $read([250]); // Только после принятия DATA сообщаем браузеру об успехе.
        @fwrite($stream, "QUIT\r\n");
    } finally {
        fclose($stream);
    }
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    finish(405);
}
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 20000) finish(413);

$source = @file_get_contents(__DIR__ . '/config/config.js');
// Комментарии допустимы перед присваиванием; внутри объекта — только JSON, без eval.
if ($source === false || !preg_match('/\A(?:\xEF\xBB\xBF)?(?:\s|\/\/[^\r\n]*|\/\*.*?\*\/)*window\.site\s*=\s*(\{.*\})\s*;\s*\z/s', $source, $matches)) {
    error_log('Contact form: cannot read the window.site JSON assignment in config/config.js.');
    finish(500);
}
$config = json_decode($matches[1], true);
if (!is_array($config) || !isset($config['form']) || !is_array($config['form'])
    || !isset($config['form']['options']) || !is_array($config['form']['options'])
    || $config['form']['options'] === [] || !is_string($config['form']['subject'] ?? null)) {
    error_log('Contact form: invalid form configuration in config/config.js.');
    finish(500);
}
$name = field('name', 80);
$email = field('email', 254);
$service = field('service', 80);
$message = field('message', 2000, true);
$honeypot = $_POST['website'] ?? '';
if (!is_string($honeypot) || $honeypot !== '' || ($_POST['consent'] ?? '') !== 'yes'
    || !validEmail($email) || !in_array($service, $config['form']['options'], true)) finish(422);

$to = is_string($config['email'] ?? null) ? trim($config['email']) : '';
$configuredFrom = $config['form']['fromEmail'] ?? '';
if (!is_string($configuredFrom)) finish(500);
$from = trim(setting('CONTACT_FROM_EMAIL', $configuredFrom !== '' ? $configuredFrom : $to));
if (!validEmail($to) || !validEmail($from) || preg_match('/\.example\z/i', $to) || preg_match('/\.example\z/i', $from)) {
    error_log('Contact form: configure a real recipient and an authorized sender email.');
    finish(503);
}
$subjectText = trim(preg_replace('/[\x00-\x1f\x7f]+/', ' ', $config['form']['subject']));
if ($subjectText === '' || strlen($subjectText) > 500) finish(500);
$subject = encodedSubject($subjectText);
$headers = [
    'From: ' . $from,
    'Reply-To: ' . $email,
    'Date: ' . date(DATE_RFC2822),
    'Message-ID: <' . bin2hex(random_bytes(16)) . '@' . substr(strrchr($from, '@'), 1) . '>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
];
$message = str_replace(["\r\n", "\r"], "\n", $message);
$body = chunk_split(base64_encode("Name: $name\r\nEmail: $email\r\nService: $service\r\n\r\n" . str_replace("\n", "\r\n", $message)), 76, "\r\n");

try {
    $smtp = [];
    foreach ($smtpSettings as $key => $value) {
        $smtp[$key] = setting('CONTACT_SMTP_' . strtoupper($key), (string) $value);
    }
    $smtp['host'] = trim($smtp['host']);
    if ($smtp['host'] !== '') {
        sendSmtp($smtp, $from, $to, $subject, $headers, $body);
    } else {
        if (!function_exists('mail')) throw new RuntimeException('PHP mail() is unavailable. Configure mail or SMTP.');
        // На Unix задаём также envelope sender для возвратов и проверки SPF.
        $accepted = PHP_OS_FAMILY === 'Windows'
            ? @mail($to, $subject, $body, implode("\r\n", $headers))
            : @mail($to, $subject, $body, implode("\r\n", $headers), '-f' . escapeshellarg($from));
        if (!$accepted) throw new RuntimeException('PHP mail() rejected the message. Configure mail or SMTP.');
    }
} catch (Throwable $error) {
    error_log('Contact form: ' . $error->getMessage());
    finish(503);
}
finish(200);
