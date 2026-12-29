<?php

declare(strict_types=1);

/**
 * The module's translatable strings.
 *
 *     php scripts/strings.php           writes language/template.pot, then compiles every language/*.po to the .mo Omeka loads
 *     php scripts/strings.php --check   exits 1 when one of these files is out of date, or a string has no translation
 *
 * Read as Omeka's own tools do: a literal on a line that ends in « // @translate »,
 * and the literal of a translate('…') call.
 */

$root = dirname(__DIR__);
$check = in_array('--check', $argv, true);
$problems = [];

/** Writes a generated file, or with --check compares it with the one that is there. */
$put = static function (string $file, string $content) use ($root, $check, &$problems): void {
    if (!$check) {
        file_put_contents("{$root}/{$file}", $content);
    } elseif (!is_file("{$root}/{$file}") || file_get_contents("{$root}/{$file}") !== $content) {
        $problems[] = "{$file} is out of date: run php scripts/strings.php and commit it.";
    }
};

// ---- The template -----------------------------------------------------------

$strings = [];
foreach (['config', 'src', 'view'] as $folder) {
    $files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator("{$root}/{$folder}", FilesystemIterator::SKIP_DOTS));
    foreach ($files as $file) {
        if (!in_array($file->getExtension(), ['php', 'phtml'], true)) {
            continue;
        }
        // Forward slashes and no line number: the template changes when a string does, not when one moves.
        $path = str_replace('\\', '/', substr($file->getPathname(), strlen($root) + 1));
        foreach (file($file->getPathname(), FILE_IGNORE_NEW_LINES) as $line) {
            $literal = '\'((?:\\\\.|[^\'\\\\])*)\'';
            $found = [];
            if (preg_match('~//\s*@translate\s*$~', $line)) {
                preg_match_all("/{$literal}/", $line, $all);
                $found[] = end($all[1]);
            }
            if (preg_match_all("/translate\\(\\s*{$literal}/", $line, $calls)) {
                array_push($found, ...$calls[1]);
            }
            foreach ($found as $string) {
                $strings[strtr($string, ["\\'" => "'", '\\\\' => '\\'])][$path] = true;
            }
        }
    }
}
ksort($strings, SORT_STRING);
$quote = static fn (string $text): string => '"' . addcslashes($text, "\"\\") . '"';
$header = static fn (string $lang): string => "Project-Id-Version: IWAC Reading Rooms\nMIME-Version: 1.0\n"
    . "Content-Type: text/plain; charset=UTF-8\nContent-Transfer-Encoding: 8bit\nLanguage: {$lang}\n";
$template = "# IWAC Reading Rooms: translation template, written by scripts/strings.php.\n#\nmsgid \"\"\nmsgstr \"\"\n"
    . implode('', array_map(static fn (string $line): string => "\"{$line}\\n\"\n", explode("\n", trim($header('')))));
foreach ($strings as $string => $paths) {
    ksort($paths);
    $template .= "\n" . implode('', array_map(static fn (string $path): string => "#: {$path}\n", array_keys($paths)))
        . "msgid {$quote($string)}\nmsgstr \"\"\n";
}
$put('language/template.pot', $template);

// ---- The catalogues ---------------------------------------------------------

/**
 * @param array<string, string> $entries
 */
$compile = static function (array $entries): string {
    ksort($entries, SORT_STRING);
    $count = count($entries);
    $texts = ['', ''];
    $tables = ['', ''];
    foreach ([array_keys($entries), array_values($entries)] as $side => $list) {
        $start = 28 + 16 * $count + strlen($texts[0]);
        foreach ($list as $text) {
            $tables[$side] .= pack('VV', strlen((string) $text), $start + strlen($texts[$side]));
            $texts[$side] .= "{$text}\0";
        }
    }
    return pack('VVVVVVV', 0x950412de, 0, $count, 28, 28 + 8 * $count, 0, 28 + 16 * $count) . implode('', $tables) . implode('', $texts);
};
foreach (glob("{$root}/language/*.po") ?: [] as $path) {
    $lang = basename($path, '.po');
    preg_match_all('/^msgid "(.+)"\R+msgstr "(.*)"$/m', (string) file_get_contents($path), $pairs);
    $entries = array_filter(array_combine(array_map('stripcslashes', $pairs[1]), array_map('stripcslashes', $pairs[2])));
    foreach (array_diff_key($strings, $entries) as $string => $paths) {
        $problems[] = "{$lang}.po does not translate: {$string}";
    }
    foreach (array_diff_key($entries, $strings) as $string => $translation) {
        $problems[] = "{$lang}.po translates a string that is gone: {$string}";
    }
    foreach ($entries as $string => $translation) {
        preg_match_all('/%(?:\d+\$)?[ds]/', $string, $wanted);
        preg_match_all('/%(?:\d+\$)?[ds]/', $translation, $given);
        if (sort($wanted[0]) && sort($given[0]) && $wanted[0] !== $given[0]) {
            $problems[] = "{$lang}.po has other placeholders in: {$string}";
        }
    }
    // No Plural-Forms: Laminas merges the catalogues of a language, core's first, and refuses one whose rule differs.
    $put("language/{$lang}.mo", $compile(['' => $header($lang)] + $entries));
}

if ($problems !== []) {
    fwrite(STDERR, implode("\n", $problems) . "\n");
    exit(1);
}
echo count($strings), " strings, up to date.\n";
