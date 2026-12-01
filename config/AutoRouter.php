<?php
class AutoRouter {
    private static $instance = null;
    private $routes = [];
    private $baseDir = '';
    
    private function __construct() {
        $this->baseDir = realpath(__DIR__ . '/../') . '/';
        $this->scanRoutes();
    }
    
    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }
    
    private function scanRoutes() {
        $this->scanDirectory('', $this->baseDir);
    }
    
    private function scanDirectory($prefix, $dir) {
        $files = scandir($dir);
        
        foreach ($files as $file) {
            if ($file === '.' || $file === '..') continue;
            
            $fullPath = $dir . $file;
            $relativePath = $prefix . $file;
            
            if (is_dir($fullPath)) {
                // Recursively scan subdirectories
                $this->scanDirectory($relativePath . '/', $fullPath . '/');
            } elseif (pathinfo($file, PATHINFO_EXTENSION) === 'php') {
                // Create route for PHP file
                $routeName = str_replace('.php', '', $relativePath);
                
                // Special handling for index.php in subdirectories
                if (basename($file) === 'index.php' && $prefix !== '') {
                    $routeName = rtrim($prefix, '/');
                }
                
                // Convert to URL-friendly format
                $urlPath = strtolower($routeName);
                $urlPath = str_replace('_', '-', $urlPath);
                
                // Store route
                $this->routes[$urlPath] = [
                    'file' => $relativePath,
                    'full_path' => $fullPath,
                    'type' => 'php'
                ];
                
                // Also store without .php extension
                if ($file !== 'index.php') {
                    $altPath = str_replace('.php', '', $urlPath);
                    if ($altPath !== $urlPath) {
                        $this->routes[$altPath] = $this->routes[$urlPath];
                    }
                }
            }
        }
    }
    
    public function getRoute($path) {
        $path = trim($path, '/');
        $path = strtolower($path);
        
        // Check exact match
        if (isset($this->routes[$path])) {
            return $this->routes[$path];
        }
        
        // Check for index route
        if ($path === '' && isset($this->routes['index'])) {
            return $this->routes['index'];
        }
        
        // Check for nested index
        if (isset($this->routes[$path . '/index'])) {
            return $this->routes[$path . '/index'];
        }
        
        return null;
    }
    
    public function getAllRoutes() {
        return $this->routes;
    }
    
    public function generateUrl($path, $params = []) {
        $path = trim($path, '/');
        $url = '/' . $path;
        
        if (!empty($params)) {
            $url .= '?' . http_build_query($params);
        }
        
        return $url;
    }
    
    public function getCurrentPath() {
        $path = isset($_GET['path']) ? $_GET['path'] : '';
        return trim($path, '/');
    }
}