<?php

declare(strict_types=1);

/**
 * Registers Omeka's autoloader, which owns Laminas and PSR as it does at run
 * time. With a PHPStan installed elsewhere, name this file with -a as well: it
 * then finds the extension below before the configuration asks for it.
 */

$omeka = rtrim((string) getenv('OMEKA_PATH'), '/\\') . '/vendor/autoload.php';
if (!is_readable($omeka)) {
    fwrite(STDERR, "Set OMEKA_PATH to an Omeka S tree with its vendor/ before running PHPStan.\n");
    exit(1);
}
require_once $omeka;
require_once __DIR__ . '/ViewHelpers.php';
require_once __DIR__ . '/ViewHelper.php';
require_once __DIR__ . '/Partial.php';
