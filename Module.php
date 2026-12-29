<?php

declare(strict_types=1);

/**
 * IwacReadingRooms: walkable 3D reading rooms for the Islam West Africa Collection.
 *
 *   • A page per room, filling the window (Controller\Site\RoomController).
 *   • A page block that shows a room's picture and opens the room inside the
 *     page (Site\BlockLayout\ReadingRoom).
 *
 * The room itself is JavaScript: asset/js is the engine, the same for every
 * room, and asset/rooms/<room> is one room. PHP reads only asset/rooms/<room>/room.json,
 * so adding a room changes no PHP. See docs/ROOMS.md.
 *
 * The module stores nothing: no table, no setting, no file. Only the page
 * blocks an editor adds hold data, and those belong to their page.
 */

namespace IwacReadingRooms;

use Laminas\Mvc\MvcEvent;
use Omeka\Module\AbstractModule;

class Module extends AbstractModule
{
    /**
     * @return array<string, mixed>
     */
    public function getConfig(): array
    {
        return include __DIR__ . '/config/module.config.php';
    }

    public function onBootstrap(MvcEvent $event): void
    {
        parent::onBootstrap($event);

        // Core registers every controller as an ACL resource and grants visitors nothing.
        $this->getServiceLocator()->get('Omeka\Acl')->allow(null, ['IwacReadingRooms\Controller\Site\Room']);
    }
}
