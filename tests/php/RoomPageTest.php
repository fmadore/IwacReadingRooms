<?php

declare(strict_types=1);

namespace IwacReadingRooms\Test;

use IwacReadingRooms\Room\Room;
use IwacReadingRooms\Room\RoomPage;
use IwacReadingRooms\Room\RoomRegistry;
use Laminas\View\Renderer\PhpRenderer;
use Omeka\Api\Representation\SiteRepresentation;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class RoomPageTest extends TestCase
{
    private const ROUTES = [
        'site/iwac-reading-room' => '/s/:site-slug/reading-room/:room',
        'site/iwac-salle-de-lecture' => '/s/:site-slug/salle-de-lecture/:room',
        'site/iwac-search' => '/s/:site-slug/search',
        'site/iwac-recherche' => '/s/:site-slug/recherche',
    ];

    private RoomPage $page;
    private Room $room;

    protected function setUp(): void
    {
        $rooms = new RoomRegistry(__DIR__ . '/../../asset/rooms');
        $config = include __DIR__ . '/../../config/module.config.php';
        $this->page = new RoomPage($rooms, $config['iwac_reading_rooms']['collection'], '1.2.3', true);
        $this->room = $rooms->find('togo') ?? self::fail('No room in Togo.');
    }

    /** An item as the API returns it: its identifiers, and the address a site gives it. */
    private static function item(string $identifier, string $url): object
    {
        return new class ($identifier, $url) {
            public function __construct(private string $identifier, private string $url)
            {
            }

            /**
             * @param array<string, bool> $options
             * @return list<string>
             */
            public function value(string $term, array $options): array
            {
                return $term === 'dcterms:identifier' && $options === ['all' => true] ? ['other', $this->identifier] : [];
            }

            public function siteUrl(string $slug): string
            {
                return str_replace(':slug', $slug, $this->url);
            }
        };
    }

    #[DataProvider('locales')]
    public function testTheLanguageFollowsTheSite(string $locale, string $lang, string $path): void
    {
        $view = new PhpRenderer($locale, self::ROUTES);
        self::assertSame($lang, $this->page->language($view));
        self::assertSame($path, $this->page->url($view, new SiteRepresentation('site', ''), $this->room));
    }

    /**
     * @return array<string, array{string, string, string}>
     */
    public static function locales(): array
    {
        return [
            'French' => ['fr', 'fr', '/s/site/salle-de-lecture/togo'],
            'Canadian French' => ['fr-CA', 'fr', '/s/site/salle-de-lecture/togo'],
            'American English' => ['en-US', 'en', '/s/site/reading-room/togo'],
            'German' => ['de', 'en', '/s/site/reading-room/togo'],
        ];
    }

    public function testRecordsAreAddressedByIdentifierWhereTheSiteDoesSo(): void
    {
        $view = new PhpRenderer('fr', self::ROUTES, [], self::item($this->room->first['identifier'], "/:slug/item/{$this->room->first['identifier']}"));
        $settings = $this->page->settings($view, new SiteRepresentation('afrique_ouest', ''), $this->room, false, false);
        self::assertSame(['/afrique_ouest/item/', 'identifier'], [$settings['records'], $settings['recordKey']]);
        self::assertSame('/s/afrique_ouest/recherche', $settings['search']);
    }

    public function testRecordsAreAddressedByNumberElsewhere(): void
    {
        $view = new PhpRenderer('en-US', self::ROUTES, [], self::item($this->room->first['identifier'], "/s/:slug/item/{$this->room->first['id']}"));
        $settings = $this->page->settings($view, new SiteRepresentation('westafrica', ''), $this->room, true, true);
        self::assertSame(['/s/westafrica/item/', 'id'], [$settings['records'], $settings['recordKey']]);
        self::assertSame('/s/westafrica/search', $settings['search']);
        self::assertSame([true, true], [$settings['embedded'], $settings['list']]);
    }

    public function testAnOmekaWithoutTheCollectionLinksToThePublicOne(): void
    {
        $site = new SiteRepresentation('test', '');
        $someoneElses = self::item('another-0001', '/s/:slug/item/1');
        foreach ([null, $someoneElses] as $item) {
            $settings = $this->page->settings(new PhpRenderer('en-US', self::ROUTES, [], $item), $site, $this->room, false, false);
            self::assertSame('https://islam.zmo.de/westafrica/item/', $settings['records']);
            self::assertSame('identifier', $settings['recordKey']);
            self::assertSame('https://islam.zmo.de/westafrica/search', $settings['search']);
        }
    }

    public function testWithoutTheSearchModuleThereIsNoSearch(): void
    {
        $routes = array_slice(self::ROUTES, 0, 2);
        $view = new PhpRenderer('fr', $routes, [], self::item($this->room->first['identifier'], "/:slug/item/{$this->room->first['identifier']}"));
        self::assertSame('', $this->page->settings($view, new SiteRepresentation('afrique_ouest', ''), $this->room, false, false)['search']);
    }

    public function testAlternatesLinkTheCollectionsTwoSitesAndNoOther(): void
    {
        $view = new PhpRenderer('en-US', self::ROUTES);
        self::assertSame([
            'fr' => 'https://example.org/s/afrique_ouest/salle-de-lecture/togo',
            'en' => 'https://example.org/s/westafrica/reading-room/togo',
            'x-default' => 'https://example.org/s/afrique_ouest/salle-de-lecture/togo',
        ], $this->page->alternates($view, new SiteRepresentation('westafrica', ''), $this->room));
        self::assertSame([], $this->page->alternates($view, new SiteRepresentation('test', ''), $this->room));
    }

    public function testACountIsWrittenAsItsLanguageDoes(): void
    {
        self::assertSame(["6\u{202f}805", '362'], array_map(fn (int $n): string => $this->page->count(new PhpRenderer('fr', self::ROUTES), $n), [6805, 362]));
        self::assertSame('6,805', $this->page->count(new PhpRenderer('en-US', self::ROUTES), 6805));
    }

    public function testTheBuiltEngineIsUsedWhenThereIsOne(): void
    {
        self::assertStringContainsString('/asset/dist/app.js', $this->page->engine(new PhpRenderer('fr', self::ROUTES)));
    }
}
