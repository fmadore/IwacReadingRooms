<?php

declare(strict_types=1);

namespace IwacReadingRooms\Service\Controller;

use IwacReadingRooms\Controller\Site\RoomController;
use IwacReadingRooms\Room\RoomPage;
use IwacReadingRooms\Room\RoomRegistry;
use Laminas\ServiceManager\Factory\FactoryInterface;
use Psr\Container\ContainerInterface;

final class RoomControllerFactory implements FactoryInterface
{
    /**
     * @param string $requestedName
     * @param array<mixed>|null $options
     */
    public function __invoke(ContainerInterface $container, $requestedName, ?array $options = null): RoomController
    {
        return new RoomController($container->get(RoomRegistry::class), $container->get(RoomPage::class));
    }
}
