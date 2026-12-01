<?php
// ===================== SESSION =====================
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// ===================== BASE PATH (DYNAMIC) =====================
$scriptName = str_replace('\\', '/', $_SERVER['SCRIPT_NAME']);
$basePath   = rtrim(dirname($scriptName), '/');
define('BASE_PATH', $basePath === '/' ? '' : $basePath);

// ===================== ROUTES =====================
require_once __DIR__ . '/config/routes.php';

// ===================== REQUEST PATH =====================
$rawPath = $_GET['path'] ?? '';
$path    = trim($rawPath, '/');

if ($path === '') {
    header('Location: ' . BASE_PATH . '/dashboard');
    exit;
}

// Default route
$path = $path ?: 'dashboard';

// ===================== PATH SANITIZATION =====================
if (!preg_match('#^[a-zA-Z0-9/_-]+$#', $path)) {
    respond404(isAjaxRequest());
    exit;
}

// ===================== AJAX CHECK =====================
$isAjax = isAjaxRequest();

// ===================== ROUTE RESOLUTION =====================
if (!isset($routes[$path])) {
    respond404($isAjax);
    exit;
}

$route = $routes[$path];

// ===================== ROUTE HANDLING =====================
if (!isset($route['file']) || !file_exists($route['file'])) {
    respond404($isAjax);
    exit;
}

renderPage($route['file'], $isAjax);

// ===================== FUNCTIONS =====================

function isAjaxRequest(): bool
{
    return isset($_SERVER['HTTP_X_REQUESTED_WITH']) &&
           strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest';
}

function renderPage(string $file, bool $isAjax): void
{
    ob_start();
    include $file;
    $content = ob_get_clean();

    if ($isAjax) {
        echo '<div class="ajax-page-content">' . $content . '</div>';
    } else {
        $page_content = $content;
        include __DIR__ . '/template.php';
    }
}

function respond404(bool $isAjax): void
{
    http_response_code(404);

    if ($isAjax) {
        echo '<div class="ajax-page-content"><div class="error">Page not found</div></div>';
    } else {
        include __DIR__ . '/404.php';
    }
}
