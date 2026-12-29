<?php

declare(strict_types=1);

namespace IwacReadingRooms\Test;

use PHPUnit\Framework\TestCase;

final class PagesTest extends TestCase
{
    /** @var array<string, string> */
    private static array $pages;

    public static function setUpBeforeClass(): void
    {
        self::$pages = require __DIR__ . '/pages.php';
    }

    /** The browser tests open the committed pages: they must be what the templates print. */
    public function testTheCommittedPagesAreUpToDate(): void
    {
        $folder = dirname(__DIR__) . '/fixtures';
        self::assertSame(array_map('basename', glob("{$folder}/*.html") ?: []), array_values(self::sorted(array_keys(self::$pages))));
        foreach (self::$pages as $name => $html) {
            self::assertStringEqualsFile("{$folder}/{$name}", $html, 'Run php scripts/render-fixtures.php.');
        }
    }

    public function testThePagesAreWellFormed(): void
    {
        foreach (self::$pages as $name => $html) {
            $document = \Dom\HTMLDocument::createFromString(str_starts_with($html, '<!') ? $html : "<!DOCTYPE html><title>-</title><body>{$html}", LIBXML_NOERROR);
            self::assertCount(str_contains($name, '.block.') ? 0 : 1, $document->querySelectorAll('h1'), $name);
            foreach ($document->querySelectorAll('[href], [src]') as $element) {
                self::assertNotSame('', $element->getAttribute('href') ?? $element->getAttribute('src'), $name);
            }
        }
    }

    public function testAnEmbeddedRoomStaysOutOfSearchEngines(): void
    {
        self::assertStringContainsString('<meta name="robots" content="noindex">', self::$pages['togo.fr.embed.html']);
        self::assertStringNotContainsString('rel="canonical"', self::$pages['togo.fr.embed.html']);
        self::assertStringNotContainsString('noindex', self::$pages['togo.fr.html']);
    }

    /** The settings are data inside a <script>: nothing in them may close it. */
    public function testTheSettingsCannotCloseTheirScript(): void
    {
        preg_match('~<script type="application/json" id="settings">(.*?)</script>~s', self::$pages['togo.en.html'], $island);
        self::assertStringNotContainsString('<', $island[1] ?? '<');
        self::assertSame('togo', json_decode($island[1], true, 8, JSON_THROW_ON_ERROR)['room']);
    }

    /**
     * @param list<string> $names
     * @return list<string>
     */
    private static function sorted(array $names): array
    {
        sort($names);
        return $names;
    }
}
