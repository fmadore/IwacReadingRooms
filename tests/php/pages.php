<?php

declare(strict_types=1);

/**
 * The pages the tests look at, printed by the module's own templates.
 *
 * @return array<string, string> file name => HTML
 */

use IwacReadingRooms\Room\RoomPage;
use IwacReadingRooms\Room\RoomRegistry;
use Laminas\View\Renderer\PhpRenderer;
use Omeka\Api\Representation\SiteRepresentation;

require_once __DIR__ . '/omeka.php';
$root = dirname(__DIR__, 2);
foreach (['Room', 'RoomRegistry', 'RoomPage'] as $class) {
    require_once "{$root}/src/Room/{$class}.php";
}

return (static function () use ($root): array {
    $routes = [
        'site/iwac-reading-room' => '/s/:site-slug/reading-room/:room',
        'site/iwac-salle-de-lecture' => '/s/:site-slug/salle-de-lecture/:room',
    ];
    $rooms = new RoomRegistry("{$root}/asset/rooms");
    $config = include "{$root}/config/module.config.php";
    $page = new RoomPage($rooms, $config['iwac_reading_rooms']['collection'], '0.0.0', false);
    $pages = [];
    foreach (
        [
            'fr' => [new SiteRepresentation('afrique_ouest', 'Collection Islam Afrique de l’Ouest'), 'fr'],
            'en' => [new SiteRepresentation('westafrica', 'Islam West Africa Collection'), 'en-US'],
        ] as $lang => [$site, $locale]
    ) {
        $view = new PhpRenderer($locale, $routes, $lang === 'fr' ? include __DIR__ . '/messages.php' : []);
        foreach ($rooms->all() as $room) {
            $shared = ['site' => $site, 'room' => $room, 'page' => $page];
            $pages["{$room->id}.{$lang}.html"] = $view->render('iwac-reading-rooms/site/room/show', $shared + ['embedded' => false, 'list' => false]);
            $pages["{$room->id}.{$lang}.embed.html"] = $view->render('iwac-reading-rooms/site/room/show', $shared + ['embedded' => true, 'list' => false]);
            $pages["{$room->id}.{$lang}.block.html"] = $view->render('common/block-layout/iwac-reading-room', $shared + [
                'heading' => $lang === 'fr' ? 'Une salle à parcourir' : 'A room to walk through',
                'introduction' => $lang === 'fr' ? '<p>Texte d’introduction.</p>' : '<p>An introduction.</p>',
            ]);
        }
    }
    return $pages;
})();
