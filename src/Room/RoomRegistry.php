<?php

declare(strict_types=1);

namespace IwacReadingRooms\Room;

/**
 * The rooms the module holds: one folder of asset/rooms each, with a room.json.
 */
final class RoomRegistry
{
    /** @var array<string, Room>|null */
    private ?array $rooms = null;

    public function __construct(private readonly string $directory)
    {
    }

    /**
     * @return array<string, Room> by id, in the folders' order
     */
    public function all(): array
    {
        if ($this->rooms === null) {
            $this->rooms = [];
            foreach (glob($this->directory . '/*/room.json') ?: [] as $path) {
                $room = Room::fromFile($path);
                $this->rooms[$room->id] = $room;
            }
        }
        return $this->rooms;
    }

    public function find(string $id): ?Room
    {
        return $this->all()[$id] ?? null;
    }
}
