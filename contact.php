<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function finish(int $status): void {
    http_response_code($status);
    echo json_encode(['ok' => $status === 200]);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') finish(405);
$source = file_get_contents(__DIR__ . '/config/config.js');
$config = json_decode(trim(substr($source, strpos($source, '{')), " ;\n\r\t"), true);
if (!is_array($config)) finish(500);
function field(string $key, int $max): string {
    $value = $_POST[$key] ?? '';
    if (!is_string($value) || trim($value) === '' || strlen($value) > $max * 4 || strpos($value, "\0") !== false) finish(422);
    return trim($value);
}
$name = field('name',80);
$email = field('email',254);
$service = field('service',80);
$message = field('message',2000);
if (!empty($_POST['website']) || ($_POST['consent'] ?? '') !== 'yes' || !filter_var($email,FILTER_VALIDATE_EMAIL) || !in_array($service,$config['form']['options'],true) || preg_match('/[\r\n]/',$email.$name)) finish(422);
$to = $config['email'];
if (!filter_var($to,FILTER_VALIDATE_EMAIL) || preg_match('/\.example$/i',$to) || !function_exists('mail')) finish(503);
$headers = ['From'=>$to,'Reply-To'=>$email,'Content-Type'=>'text/plain; charset=UTF-8'];
$body = "Name: $name\nEmail: $email\nService: $service\n\n$message";
finish(@mail($to,str_replace(["\r","\n"],' ',$config['form']['subject']),$body,$headers) ? 200 : 503);
