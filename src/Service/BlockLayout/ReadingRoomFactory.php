<?php

declare(strict_types=1);

namespace IwacReadingRooms\Service\BlockLayout;

use IwacReadingRooms\Room\RoomPage;
use IwacReadingRooms\Room\RoomRegistry;
use IwacReadingRooms\Site\BlockLayout\ReadingRoom;
use Laminas\ServiceManager\Factory\FactoryInterface;
use Psr\Container\ContainerInterface;

final class ReadingRoomFactory implements FactoryInterface
{
    /**
     * @param string $requestedName
     * @param array<mixed>|null $options
     */
    public function __invoke(ContainerInterface $container, $requestedName, ?array $options = null): ReadingRoom
    {
        return new ReadingRoom(
            $container->get(RoomRegistry::class),
            $container->get(RoomPage::class),
            $container->get('Omeka\HtmlPurifier')
        );
    }
}
