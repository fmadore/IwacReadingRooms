<?php

declare(strict_types=1);

/**
 * The French catalogue as an array, read from language/fr.po.
 *
 * @return array<string, string>
 */

preg_match_all('/^msgid "(.+)"\nmsgstr "(.+)"$/m', (string) file_get_contents(dirname(__DIR__, 2) . '/language/fr.po'), $pairs);
return array_combine(array_map('stripcslashes', $pairs[1]), array_map('stripcslashes', $pairs[2]));
