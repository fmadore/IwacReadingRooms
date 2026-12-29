<?php

declare(strict_types=1);

namespace IwacReadingRooms\Test;

use IwacReadingRooms\Room\Room;
use IwacReadingRooms\Room\RoomRegistry;
use PHPUnit\Framework\TestCase;

final class RoomTest extends TestCase
{
    private const ROOMS = __DIR__ . '/../../asset/rooms';

    public function testEveryFolderOfAssetRoomsIsARoom(): void
    {
        $rooms = (new RoomRegistry(self::ROOMS))->all();
        self::assertSame(array_map('basename', glob(self::ROOMS . '/*') ?: []), array_keys($rooms));
        foreach ($rooms as $room) {
            foreach (['fr', 'en'] as $lang) {
                foreach (['title', 'place', 'teaser', 'summary'] as $text) {
                    self::assertNotSame('', $room->$text($lang), $text);
                }
            }
            self::assertNotSame($room->place('fr'), $room->place('en'));
        }
    }

    public function testAnUnknownRoomIsNull(): void
    {
        $rooms = new RoomRegistry(self::ROOMS);
        self::assertNull($rooms->find('nowhere'));
        self::assertNull($rooms->find('../rooms/togo'));
        self::assertSame('togo', $rooms->find('togo')?->id);
    }

    public function testALanguageTheRoomDoesNotSpeakGetsEnglish(): void
    {
        $room = (new RoomRegistry(self::ROOMS))->find('togo');
        self::assertSame($room?->place('en'), $room?->place('de'));
    }

    public function testACardInTheWrongFolderIsRefused(): void
    {
        $folder = sys_get_temp_dir() . '/iwac-reading-rooms-' . bin2hex(random_bytes(4)) . '/elsewhere';
        mkdir($folder, 0777, true);
        copy(self::ROOMS . '/togo/room.json', "{$folder}/room.json");
        try {
            $this->expectException(\UnexpectedValueException::class);
            Room::fromFile("{$folder}/room.json");
        } finally {
            unlink("{$folder}/room.json");
            rmdir($folder);
            rmdir(dirname($folder));
        }
    }
}
