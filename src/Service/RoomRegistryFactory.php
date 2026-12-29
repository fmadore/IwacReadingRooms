<?php

declare(strict_types=1);

namespace IwacReadingRooms\Service;

use IwacReadingRooms\Room\RoomRegistry;
use Laminas\ServiceManager\Factory\FactoryInterface;
use Psr\Container\ContainerInterface;

final class RoomRegistryFactory implements FactoryInterface
{
    /**
     * @param string $requestedName
     * @param array<mixed>|null $options
     */
    public function __invoke(ContainerInterface $container, $requestedName, ?array $options = null): RoomRegistry
    {
        return new RoomRegistry(dirname(__DIR__, 2) . '/asset/rooms');
    }
}
