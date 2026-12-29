<?php

declare(strict_types=1);

/**
 * Prints the module's pages into tests/fixtures, for the browser tests.
 *
 *     php scripts/render-fixtures.php           after any change under view/, src/Room/ or language/
 *     php scripts/render-fixtures.php --check   exits 1 when a committed page is out of date
 */

$directory = dirname(__DIR__) . '/tests/fixtures';
$stale = [];
foreach (require dirname(__DIR__) . '/tests/php/pages.php' as $name => $html) {
    if (in_array('--check', $argv, true)) {
        if (!is_file("{$directory}/{$name}") || file_get_contents("{$directory}/{$name}") !== $html) {
            $stale[] = $name;
        }
        continue;
    }
    file_put_contents("{$directory}/{$name}", $html);
}
if ($stale !== []) {
    fwrite(STDERR, 'Out of date: ' . implode(', ', $stale) . ". Run php scripts/render-fixtures.php and commit the result.\n");
    exit(1);
}
echo "tests/fixtures is up to date.\n";
