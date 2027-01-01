<?php

declare(strict_types=1);

/**
 * The module in a running Omeka S: installed, put in a page of two sites, and asked for its pages.
 *
 *     OMEKA_PATH=/path/to/omeka-s OMEKA_DB_USER=… OMEKA_DB_NAME=… php tests/omeka/render.php
 *     … php tests/omeka/render.php --serve     keep the sites up afterwards, to look at them
 *
 * PHPUnit prints the templates against stand-ins for Omeka's helpers, and says nothing of what only
 * Omeka decides: whether the routes win over core's own, whether a visitor may see the page, whether
 * the block can be edited and saved, whether French reaches the page. This does.
 *
 * The release directory must be disposable and hold the module as modules/IwacReadingRooms:
 * config/database.ini and config/local.config.php are rewritten. With IWAC-SEO unpacked in
 * modules/IwacSeo, the two are also tried together, as on islam.zmo.de; with IWAC-theme in
 * themes/IWAC-theme, the collection's two sites wear it. What is not there is left out. The database
 * must exist and be empty; nothing is dropped, and a database that already holds tables is refused.
 *
 * What the block looks like in the theme is for a browser: theme.spec.mjs, on the sites that --serve keeps up.
 *
 * Environment: OMEKA_DB_HOST (127.0.0.1), OMEKA_DB_PORT, OMEKA_DB_USER, OMEKA_DB_PASSWORD,
 * OMEKA_DB_NAME, OMEKA_PORT (8098).
 *
 * After IWAC-theme's test/php/omeka-render.php.
 */

$omekaPath = rtrim((string) getenv('OMEKA_PATH'), '/\\');
$port = (int) (getenv('OMEKA_PORT') ?: 8098);

// ---- Router: this file is also the built-in server's router script ----------

if (PHP_SAPI === 'cli-server') {
    $file = realpath($omekaPath . rawurldecode((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH)));
    if (
        $file !== false && is_file($file) && str_starts_with($file, realpath($omekaPath) . DIRECTORY_SEPARATOR)
        && !in_array(pathinfo($file, PATHINFO_EXTENSION), ['php', 'phtml', 'ini'], true)
    ) {
        return false;
    }
    // Laminas derives the base path from these; the built-in server sets them to the requested path.
    $_SERVER['SCRIPT_NAME'] = $_SERVER['PHP_SELF'] = '/index.php';
    $_SERVER['SCRIPT_FILENAME'] = "{$omekaPath}/index.php";
    chdir($omekaPath);
    require "{$omekaPath}/index.php";
    return true;
}

// ---- Command line -----------------------------------------------------------

$fail = static function (string $message): never {
    fwrite(STDERR, "{$message}\n");
    exit(2);
};
if ($omekaPath === '' || !is_file("{$omekaPath}/vendor/autoload.php")) {
    $fail('OMEKA_PATH must point to an unpacked Omeka S release.');
}
$module = "{$omekaPath}/modules/IwacReadingRooms";
if (!is_file("{$module}/config/module.ini")) {
    $fail("The module must be installed as {$module}.");
}
$db = [
    'user' => (string) getenv('OMEKA_DB_USER'),
    'password' => (string) getenv('OMEKA_DB_PASSWORD'),
    'dbname' => (string) getenv('OMEKA_DB_NAME'),
    'host' => getenv('OMEKA_DB_HOST') ?: '127.0.0.1',
    'port' => getenv('OMEKA_DB_PORT') ?: '3306',
];
if ($db['user'] === '' || $db['dbname'] === '') {
    $fail('OMEKA_DB_USER and OMEKA_DB_NAME name the empty database to install into.');
}
$pdo = new PDO("mysql:host={$db['host']};port={$db['port']};dbname={$db['dbname']}", $db['user'], $db['password']);
if ($pdo->query('SHOW TABLES')->fetchColumn() !== false) {
    $fail("Database {$db['dbname']} is not empty; this script only installs into an empty one.");
}
$ini = '';
foreach ($db as $key => $value) {
    $ini .= $key . ' = "' . addcslashes($value, '"\\') . "\"\n";
}
file_put_contents("{$omekaPath}/config/database.ini", $ini);

chdir($omekaPath);
require "{$omekaPath}/bootstrap.php";
error_reporting(E_ALL & ~E_DEPRECATED);

// Omeka turns an exception into a plain 500 page and tells only its own log, which is off by default.
$omekaLog = "{$omekaPath}/logs/application.log";
file_put_contents($omekaLog, '');
$localConfig = require "{$omekaPath}/config/local.config.php";
$localConfig['logger']['log'] = true;
file_put_contents("{$omekaPath}/config/local.config.php", '<?php return ' . var_export($localConfig, true) . ";\n");

// ---- Install ----------------------------------------------------------------

/** A fresh Omeka, as whoever is signed in: what is installed is read once per boot. */
$boot = static fn (): object
    => Omeka\Mvc\Application::init(require 'application/config/application.config.php')->getServiceManager();
$signIn = static function (object $services): object {
    $user = $services->get('Omeka\EntityManager')->getRepository('Omeka\Entity\User')->findOneBy(['email' => 'test@example.com']);
    $services->get('Omeka\AuthenticationService')->getStorage()->write($user);
    return $services;
};

$installer = $boot()->get('Omeka\Installer');
$installer->registerVars(
    'Omeka\Installation\Task\CreateFirstUserTask',
    ['name' => 'Test', 'email' => 'test@example.com', 'password-confirm' => ['password' => 'test-password-1']]
);
$installer->registerVars('Omeka\Installation\Task\AddDefaultSettingsTask', [
    'administrator_email' => 'test@example.com', 'installation_title' => 'Test installation',
    'time_zone' => 'UTC', 'locale' => 'en_US', 'server_url' => '',
]);
if (!$installer->install()) {
    $fail("Omeka did not install:\n  " . implode("\n  ", array_map('strval', $installer->getErrors())));
}
$modules = $signIn($boot())->get('Omeka\ModuleManager');
$modules->install($modules->getModule('IwacReadingRooms'));

// ---- Seed -------------------------------------------------------------------

$services = $signIn($boot());
$api = $services->get('Omeka\ApiManager');
$block = static fn (array $data): array => ['o:layout' => 'iwacReadingRoom', 'o:data' => $data];
// The collection's two sites under its own theme when it is there, and one under the theme that Omeka ships.
$themed = is_file("{$omekaPath}/themes/IWAC-theme/config/theme.ini");
$theme = $themed ? 'IWAC-theme' : 'default';
$sites = [
    'westafrica' => ['Islam West Africa Collection', 'en_US', $theme, 'A room to walk through', 'An introduction.'],
    'afrique_ouest' => ['Collection Islam Afrique de l’Ouest', 'fr', $theme, 'Une salle à parcourir', 'Texte d’introduction.'],
    'elsewhere' => ['Another collection', 'en_US', 'default', 'A room to walk through', 'An introduction.'],
];
foreach ($sites as $slug => [$title, $locale, $siteTheme, $heading, $introduction]) {
    $id = $api->create('sites', [
        'o:title' => $title, 'o:slug' => $slug, 'o:theme' => $siteTheme, 'o:is_public' => true,
    ])->getContent()->id();
    // As an editor lays out a page: a title and some text, then the room.
    $api->create('site_pages', [
        'o:site' => ['o:id' => $id], 'o:slug' => 'room', 'o:title' => 'Room', 'o:is_public' => true,
        'o:layout' => 'grid', 'o:layout_data' => ['grid_columns' => 12],
        'o:block' => [
            ['o:layout' => 'pageTitle', 'o:data' => []],
            ['o:layout' => 'html', 'o:data' => ['html' => '<h2>Section</h2><p>Text above the room.</p>']],
            $block([
                'room' => 'togo', 'heading' => " {$heading} ", 'introduction' => "<p>{$introduction}</p><script>alert(1)</script>",
            ]),
            ['o:layout' => 'html', 'o:data' => ['html' => '<p>Text below it.</p>']],
        ],
    ]);
    $services->get('Omeka\Settings\Site')->set('locale', $locale, $id);
}
$api->create('sites', ['o:title' => 'Private', 'o:slug' => 'private', 'o:theme' => 'default', 'o:is_public' => false]);

// ---- Serve ------------------------------------------------------------------

$log = tempnam(sys_get_temp_dir(), 'omeka-render-');
$nowhere = PHP_OS_FAMILY === 'Windows' ? 'NUL' : '/dev/null';
$server = proc_open(
    [PHP_BINARY, '-d', 'log_errors=1', '-d', "error_log={$log}", '-S', "127.0.0.1:{$port}", '-t', $omekaPath, __FILE__],
    [['file', $nowhere, 'r'], ['file', $nowhere, 'w'], ['file', $nowhere, 'w']],
    $pipes,
    $omekaPath,
    ['OMEKA_PATH' => $omekaPath] + getenv()
);
register_shutdown_function(static function () use ($server, $log): void {
    proc_terminate($server);
    @unlink($log);
});

/** @return array{0: int, 1: string, 2: string, 3: string} the status, the page, a Cookie header for what it set, and where it leads */
$get = static function (string $path, array $headers = [], array $post = []) use ($port): array {
    $body = @file_get_contents("http://127.0.0.1:{$port}{$path}", false, stream_context_create(['http' => [
        'ignore_errors' => true, 'follow_location' => 0, 'timeout' => 30, 'header' => $headers,
    ] + ($post ? ['method' => 'POST', 'content' => http_build_query($post)] : [])]));
    [$status, $cookies, $location] = [0, [], ''];
    foreach (http_get_last_response_headers() ?? [] as $line) {
        if (preg_match('#^HTTP/\S+ (\d+)#', $line, $m)) {
            $status = (int) $m[1];
        } elseif (preg_match('/^Set-Cookie: ([^;]+)/i', $line, $m)) {
            $cookies[] = $m[1];
        } elseif (preg_match('/^Location: (.+)/i', $line, $m)) {
            $location = trim($m[1]);
        }
    }
    // Attribute values arrive entity-encoded down to the slash (escapeHtmlAttr).
    return [$status, html_entity_decode((string) $body, ENT_QUOTES | ENT_HTML5, 'UTF-8'), 'Cookie: ' . implode('; ', $cookies), $location];
};
for ($tries = 0; $tries < 50 && $get('/')[0] === 0; $tries++) {
    usleep(200_000);
}

// ---- Check ------------------------------------------------------------------

$failures = [];
$checks = 0;
$expect = static function (string $what, bool $holds) use (&$failures, &$checks): void {
    $checks++;
    if (!$holds) {
        $failures[] = $what;
    }
};
/** GET $path: the status, every needle printed, every '!needle' not. Returns the page. */
$page = static function (string $path, int $status, array $needles, array $headers = []) use ($get, $expect): string {
    [$got, $body] = $get($path, $headers);
    $expect("{$path}: HTTP {$got}, expected {$status}", $got === $status);
    foreach ($got === $status ? $needles : [] as $needle) {
        $absent = $needle[0] === '!';
        $text = $absent ? substr($needle, 1) : $needle;
        $expect("{$path}: " . ($absent ? 'prints' : 'does not print') . " {$text}", str_contains($body, $text) !== $absent);
    }
    return $body;
};
$settings = static function (string $html): array {
    preg_match('#<script type="application/json" id="settings">(.*?)</script>#s', $html, $m);
    return json_decode($m[1] ?? '{}', true) ?: [];
};
$assets = '/modules/IwacReadingRooms/asset';

// The block, to a visitor, in each site's language.
$page('/s/westafrica/page/room', 200, [
    '>A room to walk through</h2>', '<p>An introduction.</p>', '!alert(1)', 'A reading room in Togo',
    'href="/s/westafrica/reading-room/togo"', 'href="/s/westafrica/reading-room/togo?list=1"', 'Enter the room',
    "{$assets}/css/block.css?v=", "{$assets}/js/block.js?v=", "{$assets}/rooms/togo/img/apercu-jour-large.webp",
]);
$page('/s/afrique_ouest/page/room', 200, [
    '>Une salle à parcourir</h2>', 'Une salle de lecture au Togo', 'Entrer dans la salle', 'Parcourir la liste',
    'href="/s/afrique_ouest/salle-de-lecture/togo"', '!Enter the room',
]);

$page('/s/elsewhere/page/room', 200, ['>A room to walk through</h2>', 'href="/s/elsewhere/reading-room/togo"', 'Enter the room']);

// The theme prints the page around the block, the text above it and below it, and nothing around the room.
$around = $themed ? ['class="main-header', 'id="menu-drawer"', 'class="main-footer', '/themes/IWAC-theme/asset/css/style.css'] : ['/themes/default/asset/css/style.css'];
$page('/s/westafrica/page/room', 200, [...$around, 'Text above the room.', 'Text below it.']);
$page('/s/westafrica/reading-room/togo', 200, array_map(static fn (string $printed): string => "!{$printed}", $around));

// The room's own page. A site of the same Omeka that has no translation names none.
$page('/s/elsewhere/reading-room/togo', 200, ['<html lang="en">', '· Another collection</title>', '!hreflang']);
$html = $page('/s/westafrica/reading-room/togo', 200, [
    '<html lang="en">', 'In the Stacks – A reading room in Togo · Islam West Africa Collection</title>', 'This room needs JavaScript.',
    'hreflang="fr" href="http://127.0.0.1:' . $port . '/s/afrique_ouest/salle-de-lecture/togo"', 'rel="canonical"', '!noindex',
    "{$assets}/css/room.css?v=", 'fonts/public-sans-latin-wght-normal.woff2" as="font"', '!<nav', '!<footer',
]);
$told = $settings($html);
$expect("the engine is told of the collection's public site, for want of its records here", ($told['records'] ?? '') === 'https://islam.zmo.de/westafrica/item/' && $told['recordKey'] === 'identifier');
$expect("the engine is told where its files are: {$assets}/", ($told['assets'] ?? '') === "{$assets}/");
$expect('the engine is told the version in module.ini', ($told['version'] ?? '') === parse_ini_file("{$module}/config/module.ini")['version']);
$expect('the room does not open as a list unasked', ($told['list'] ?? null) === false);
$expect('the English list links to Grande Salle', in_array('/s/westafrica/reading-room/grande-salle', array_column($told['rooms'], 'url'), true));
$large = $settings($page('/s/afrique_ouest/salle-de-lecture/grande-salle?list=1', 200, [
    '<html lang="fr">', 'Dans les rayonnages – Une grande salle pour cinq pays',
]));
$expect('Grande Salle also opens without the drawing', $large['room'] === 'grande-salle' && $large['list'] === true);
$expect('the back door leads to Togo on the same site', (array_column($large['rooms'], 'url', 'id')['togo'] ?? '') === '/s/afrique_ouest/salle-de-lecture/togo');
$html = $page('/s/afrique_ouest/salle-de-lecture/togo?list=1', 200, ['<html lang="fr">', 'Dans les rayonnages – Une salle de lecture au Togo', 'Cette salle a besoin de JavaScript.']);
$expect('?list=1 opens the list', ($settings($html)['list'] ?? null) === true);
$html = $page('/s/westafrica/reading-room/togo?embed=1', 200, ['noindex', '!rel="canonical"', 'target="_top"']);
$expect('?embed=1 is the frame of the block', ($settings($html)['embedded'] ?? null) === true);
// Every file the page names is there: the release carries the built engine, a checkout may not.
preg_match_all("#{$assets}/[^\"')?\\s]+#", $html, $named);
foreach (array_unique($named[0]) as $file) {
    if ($file !== "{$assets}/") {
        $page($file, 200, []);
    }
}

// What is not there.
foreach (['/s/westafrica/reading-room/nowhere', '/s/afrique_ouest/salle-de-lecture/nowhere', '/s/westafrica/reading-room', '/s/nowhere/reading-room/togo'] as $missing) {
    $page($missing, 404, []);
}

// A private site keeps its rooms to itself, and does not say it exists. An editor's session, below, opens them.
$page('/s/private/reading-room/togo', 404, ['!id="settings"']);

// An Omeka that holds the collection: links to records and to the site's own pages. The id is what tells it.
$first = json_decode((string) file_get_contents("{$module}/asset/rooms/togo/room.json"), true)['first'];
$property = $api->search('properties', ['term' => 'dcterms:identifier'])->getContent()[0]->id();
$services->get('Omeka\Connection')->executeStatement("ALTER TABLE resource AUTO_INCREMENT = {$first['id']}");
$itemId = $api->create('items', ['dcterms:identifier' => [
    ['property_id' => $property, 'type' => 'literal', '@value' => $first['identifier']],
]])->getContent()->id();
$expect("the test's record has the id of the collection's: {$itemId}, expected {$first['id']}", $itemId === $first['id']);
$told = $settings($page('/s/westafrica/reading-room/togo', 200, []));
$expect('links to records follow the site: ' . ($told['records'] ?? ''), [$told['records'] ?? '', $told['recordKey'] ?? ''] === ['/s/westafrica/item/', 'id']);
$expect('no link to a search page without the search module', ($told['search'] ?? null) === '');

// An editor's side: the block's form, a page saved with it, and a room that does not exist refused.
[, $login, $session] = $get('/login');
preg_match('/name="loginform_csrf" value="([^"]+)"/', $login, $csrf);
[, , $session] = $get(
    '/login',
    [$session, 'Content-Type: application/x-www-form-urlencoded'],
    ['email' => 'test@example.com', 'password' => 'test-password-1', 'loginform_csrf' => $csrf[1] ?? '']
);
$page('/admin/site/s/westafrica/page/room', 200, [
    'IWAC Reading Room', '[o:data][room]"', '<option value="togo" selected>A reading room in Togo</option>',
    'value="A room to walk through"', 'Printed above the room.', '<p>An introduction.</p>', '!alert(1)',
], [$session]);
$page('/s/private/reading-room/togo', 200, ['id="settings"'], [$session]);
$refused = null;
try {
    $api->create('site_pages', [
        'o:site' => ['o:id' => 1], 'o:slug' => 'nowhere', 'o:title' => 'Nowhere', 'o:block' => [$block(['room' => 'nowhere'])],
    ]);
} catch (Omeka\Api\Exception\ValidationException $exception) {
    $refused = json_encode($exception->getErrorStore()->getErrors());
}
$expect('a block without a room is refused, and says why: ' . $refused, str_contains((string) $refused, 'Choose a reading room for the block.'));
$text = $services->get('Omeka\Connection')->fetchFirstColumn("SELECT text FROM fulltext_search WHERE resource = 'site_pages'");
$expect("the site's own search finds the page by what the room holds", $text !== [] && array_filter($text, static fn (string $t): bool => !str_contains($t, '329')) === []);

// Beside IWAC-SEO, as on islam.zmo.de: no /s/ in any address, and records named by their identifier.
/** One step of a module's life, in a process of its own. Returns the state that results. */
$step = static function (string $action, string $id = 'IwacReadingRooms') use ($omekaPath, $expect, $log): string {
    $process = proc_open(
        [PHP_BINARY, '-d', 'log_errors=1', '-d', "error_log={$log}", '-d', 'display_errors=0', __DIR__ . '/step.php', $action, $id],
        [1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
        $pipes,
        $omekaPath,
        ['OMEKA_PATH' => $omekaPath] + getenv()
    );
    [$state, $errors] = [trim((string) stream_get_contents($pipes[1])), trim((string) stream_get_contents($pipes[2]))];
    $status = proc_close($process);
    $expect("{$id}: {$action} failed. {$errors}", $status === 0);
    return $state;
};
$beside = is_file("{$omekaPath}/modules/IwacSeo/Module.php");
if ($beside) {
    $expect('IWAC-SEO installs beside the module', $step('install', 'IwacSeo') === 'active');
    $page('/westafrica/page/room', 200, [
        'href="/westafrica/reading-room/togo"', 'href="/westafrica/reading-room/togo?list=1"', '!/s/westafrica/reading-room',
    ]);
    $told = $settings($page('/westafrica/reading-room/togo', 200, [
        '<html lang="en">', '!/s/westafrica', '!/s/afrique_ouest',
        'hreflang="fr" href="http://127.0.0.1:' . $port . '/afrique_ouest/salle-de-lecture/togo"',
    ]));
    $expect('beside IWAC-SEO, records are named by identifier: ' . ($told['records'] ?? ''), [$told['records'] ?? '', $told['recordKey'] ?? ''] === ['/westafrica/item/', 'identifier']);
    $page("/westafrica/item/{$first['identifier']}", 200, []);
    $told = $settings($page('/afrique_ouest/salle-de-lecture/togo', 200, ['<html lang="fr">']));
    $expect('beside IWAC-SEO, the French site has its own addresses: ' . ($told['page'] ?? ''), ($told['page'] ?? '') === '/afrique_ouest/salle-de-lecture/togo');
    [$status, , , $location] = $get('/s/westafrica/reading-room/togo?list=1');
    $expect("the address with /s/ leads to the one without: HTTP {$status}, {$location}", $status === 301 && str_ends_with($location, '/westafrica/reading-room/togo?list=1'));
    $large = $settings($page('/westafrica/reading-room/grande-salle', 200, ['<html lang="en">']));
    $expect('the back door follows IWAC-SEO', (array_column($large['rooms'], 'url', 'id')['togo'] ?? '') === '/westafrica/reading-room/togo');
    $page('/westafrica/reading-room/nowhere', 404, []);
}

// The module's life. Inactive, it takes its pages with it and leaves the site standing; it comes back as it was.
if (!in_array('--serve', $argv, true)) {
    if ($beside) {
        $step('uninstall', 'IwacSeo');
    }
    $gone = static function () use ($page): void {
        $page('/s/westafrica/page/room', 200, ['!A room to walk through']);
        $page('/s/westafrica/reading-room/togo', 404, []);
    };
    $back = static function () use ($page): void {
        $page('/s/westafrica/page/room', 200, ['>A room to walk through</h2>']);
        $page('/s/westafrica/reading-room/togo', 200, []);
    };
    $expect('the module can be deactivated', $step('deactivate') === 'not_active');
    $gone();
    $expect('the module can be activated again', $step('activate') === 'active');
    $back();
    // Newer files over an older version, as an update leaves them until an administrator confirms it.
    $services->get('Omeka\Connection')->update('module', ['version' => '0.0.1'], ['id' => 'IwacReadingRooms']);
    $expect('newer files ask for an upgrade', $step('show') === 'needs_upgrade');
    $gone();
    $expect('the module can be upgraded', $step('upgrade') === 'active');
    $back();
    $step('deactivate');
    $expect('an inactive module can be uninstalled', $step('uninstall') === 'not_installed');
    $gone();
    $expect('the module can be installed again', $step('install') === 'active');
    $back();
    // It leaves as it came.
    $expect('an active module can be uninstalled', $step('uninstall') === 'not_installed');
    $gone();
}

// Anything PHP raised from a file of the module. Core's and Laminas' own deprecations are theirs to fix.
$raised = [];
foreach (file($log, FILE_IGNORE_NEW_LINES) ?: [] as $line) {
    if (preg_match('#PHP (Warning|Notice|Deprecated|Fatal error|Parse error).*[/\\\\]modules[/\\\\]IwacReadingRooms[/\\\\]#', $line)) {
        $raised[(string) preg_replace('/^\[[^]]*\]\s*/', '', $line)] = true;
    }
}
$checks++;
array_push($failures, ...array_keys($raised));

$version = Omeka\Module::VERSION;
if ($failures) {
    fwrite(STDERR, "Omeka {$version}: " . count($failures) . " failure(s) of {$checks} checks\n\n  ✗ " . implode("\n  ✗ ", $failures) . "\n");
    // Less the 404s this asked for itself.
    preg_match_all('/^(?!.*NotFoundException).*(?:Exception|Error).*$/m', (string) file_get_contents($omekaLog), $logged);
    if ($logged[0]) {
        fwrite(STDERR, "\nOmeka's log:\n  " . implode("\n  ", array_unique($logged[0])) . "\n");
    }
} else {
    echo "Omeka {$version}, " . ($themed ? 'in' : 'without') . ' IWAC-theme, ' . ($beside ? 'with' : 'without') . " IWAC-SEO: {$checks} checks passed.\n";
}
if (in_array('--serve', $argv, true)) {
    echo "Serving http://127.0.0.1:{$port}/s/westafrica/page/room and http://127.0.0.1:{$port}/s/afrique_ouest/page/room. Ctrl+C stops it.\n";
    while (proc_get_status($server)['running']) {
        sleep(1);
    }
}
exit($failures ? 1 : 0);
