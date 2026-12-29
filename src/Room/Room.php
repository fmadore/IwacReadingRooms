<?php

declare(strict_types=1);

namespace IwacReadingRooms\Room;

use UnexpectedValueException;

/**
 * One reading room, as PHP knows it: the card in asset/rooms/<room>/room.json.
 *
 * Everything else about a room is read by the engine in the browser.
 * tests/js/rooms.test.mjs holds the card to the room's own data.
 */
final class Room
{
    /**
     * @param array<string, string> $title the page's name, by language
     * @param array<string, string> $place which room this is, by language
     * @param array<string, string> $teaser something to see there, in a sentence or two, by language
     * @param array<string, string> $summary what one finds there, by language
     * @param array{id: int, identifier: string} $first a document of the room, to learn how this Omeka writes a record's address
     */
    public function __construct(
        public readonly string $id,
        private readonly array $title,
        private readonly array $place,
        private readonly array $teaser,
        private readonly array $summary,
        public readonly int $clippings,
        public readonly int $issues,
        public readonly float $megabytes,
        public readonly array $first
    ) {
    }

    public static function fromFile(string $path): self
    {
        $card = json_decode((string) file_get_contents($path), true, 8, JSON_THROW_ON_ERROR);
        $id = basename(dirname($path));
        if (!is_array($card) || ($card['id'] ?? null) !== $id) {
            throw new UnexpectedValueException("{$path} does not describe the room its folder is named after.");
        }
        return new self(
            $id,
            $card['title'],
            $card['place'],
            $card['teaser'],
            $card['summary'],
            $card['documents']['clippings'],
            $card['documents']['issues'],
            (float) $card['megabytes'],
            $card['first']
        );
    }

    public function title(string $lang): string
    {
        return $this->title[$lang] ?? $this->title['en'];
    }

    public function place(string $lang): string
    {
        return $this->place[$lang] ?? $this->place['en'];
    }

    public function teaser(string $lang): string
    {
        return $this->teaser[$lang] ?? $this->teaser['en'];
    }

    public function summary(string $lang): string
    {
        return $this->summary[$lang] ?? $this->summary['en'];
    }
}
