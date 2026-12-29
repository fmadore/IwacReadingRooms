<?php

declare(strict_types=1);

/**
 * The unit tests run without Omeka: omeka.php stands for the few classes they
 * meet. The autoloader is the module's own, so that a PHPUnit installed
 * elsewhere can run them too.
 */

spl_autoload_register(static function (string $class): void {
    foreach (['IwacReadingRooms\\Test\\' => __DIR__, 'IwacReadingRooms\\' => dirname(__DIR__, 2) . '/src'] as $prefix => $folder) {
        if (str_starts_with($class, $prefix)) {
            $file = $folder . '/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
            if (is_file($file)) {
                require_once $file;
            }
            return;
        }
    }
});
if (is_file(dirname(__DIR__, 2) . '/vendor/autoload.php')) {
    require_once dirname(__DIR__, 2) . '/vendor/autoload.php';
}
require_once __DIR__ . '/omeka.php';
