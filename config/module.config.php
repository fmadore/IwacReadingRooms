<?php

declare(strict_types=1);

namespace IwacReadingRooms;

use Laminas\Router\Http\Segment;

/**
 * A room's page, under each site: /s/westafrica/reading-room/togo, or
 * /westafrica/reading-room/togo where IWAC-SEO drops the /s/. The French site
 * links to the French address of the same page; RoomPage::url() picks one.
 */
$roomRoute = static fn (string $path): array => [
    'type' => Segment::class,
    'options' => [
        'route' => "/{$path}/:room",
        'constraints' => ['room' => '[a-z0-9-]+'],
        'defaults' => [
            '__NAMESPACE__' => 'IwacReadingRooms\Controller\Site',
            'controller' => 'Room',
            'action' => 'show',
        ],
    ],
];

return [
    'router' => [
        'routes' => [
            'site' => [
                'child_routes' => [
                    'iwac-reading-room' => $roomRoute('reading-room'),
                    'iwac-salle-de-lecture' => $roomRoute('salle-de-lecture'),
                ],
            ],
        ],
    ],
    'controllers' => [
        'factories' => [
            'IwacReadingRooms\Controller\Site\Room' => Service\Controller\RoomControllerFactory::class,
        ],
    ],
    'service_manager' => [
        'factories' => [
            Room\RoomRegistry::class => Service\RoomRegistryFactory::class,
            Room\RoomPage::class => Service\RoomPageFactory::class,
        ],
    ],
    'block_layouts' => [
        'factories' => [
            'iwacReadingRoom' => Service\BlockLayout\ReadingRoomFactory::class,
        ],
    ],
    'view_manager' => [
        'template_path_stack' => [
            dirname(__DIR__) . '/view',
        ],
    ],
    'translator' => [
        'translation_file_patterns' => [
            [
                'type' => 'gettext',
                'base_dir' => dirname(__DIR__) . '/language',
                'pattern' => '%s.mo',
                'text_domain' => null,
            ],
        ],
    ],

    /*
     * Where the documents the rooms show are kept. The module holds only
     * thumbnails: the reader's browser asks the collection for each image it needs.
     */
    'iwac_reading_rooms' => [
        'collection' => [
            'files' => 'https://islam.zmo.de/files/',
            'iiif' => 'https://islam.zmo.de/iiif/3/',
            // Its two sites, by language. « records » and « search » are read only where this Omeka does
            // not hold the collection, such as a test installation: elsewhere, links follow the current
            // site's own routes.
            'sites' => [
                'fr' => [
                    'slug' => 'afrique_ouest',
                    'records' => 'https://islam.zmo.de/afrique_ouest/item/',
                    'search' => 'https://islam.zmo.de/afrique_ouest/recherche',
                ],
                'en' => [
                    'slug' => 'westafrica',
                    'records' => 'https://islam.zmo.de/westafrica/item/',
                    'search' => 'https://islam.zmo.de/westafrica/search',
                ],
            ],
        ],
    ],
];
