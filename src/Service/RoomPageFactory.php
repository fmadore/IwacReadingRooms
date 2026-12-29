<?php

declare(strict_types=1);

namespace IwacReadingRooms\Service;

use IwacReadingRooms\Room\RoomPage;
use IwacReadingRooms\Room\RoomRegistry;
use Laminas\ServiceManager\Factory\FactoryInterface;
use Psr\Container\ContainerInterface;

final class RoomPageFactory implements FactoryInterface
{
    /**
     * @param string $requestedName
     * @param array<mixed>|null $options
     */
    public function __invoke(ContainerInterface $container, $requestedName, ?array $options = null): RoomPage
    {
        return new RoomPage(
            $container->get(RoomRegistry::class),
            $container->get('Config')['iwac_reading_rooms']['collection'],
            (string) $container->get('Omeka\ModuleManager')->getModule('IwacReadingRooms')->getIni('version'),
            is_file(dirname(__DIR__, 2) . '/asset/dist/app.js')
        );
    }
}
