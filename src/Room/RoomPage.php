<?php

declare(strict_types=1);

namespace IwacReadingRooms\Room;

use Laminas\Router\Exception\ExceptionInterface as RouterException;
use Laminas\View\Renderer\PhpRenderer;
use Omeka\Api\Representation\SiteRepresentation;

/**
 * What a room's page and its block both need to know: which language to speak,
 * where the room is, and what the engine must be told (asset/js/adresses.js
 * documents each setting).
 */
final class RoomPage
{
    /**
     * @param array{files: string, iiif: string, sites: array<string, array{slug: string, records: string, search: string}>} $collection
     */
    public function __construct(
        private readonly RoomRegistry $rooms,
        private readonly array $collection,
        private readonly string $version,
        private readonly bool $built
    ) {
    }

    /** The rooms speak French and English; any other site gets English. */
    public function language(PhpRenderer $view): string
    {
        return str_starts_with(strtolower((string) $view->lang()), 'fr') ? 'fr' : 'en';
    }

    public function url(PhpRenderer $view, SiteRepresentation $site, Room $room, bool $absolute = false): string
    {
        return $this->address($view, $this->language($view), $site->slug(), $room, $absolute);
    }

    /**
     * The same room on the collection's sites, by language. Empty on any other site.
     *
     * @return array<string, string>
     */
    public function alternates(PhpRenderer $view, SiteRepresentation $site, Room $room): array
    {
        $slugs = array_column($this->collection['sites'], 'slug');
        if (!in_array($site->slug(), $slugs, true)) {
            return [];
        }
        $links = [];
        foreach ($this->collection['sites'] as $lang => ['slug' => $slug]) {
            $links[$lang] = $this->address($view, $lang, $slug, $room, true);
        }
        // The host's root leads to the French site: the same choice as IWAC-SEO's.
        return $links + ['x-default' => $links['fr']];
    }

    private function address(PhpRenderer $view, string $lang, string $slug, Room $room, bool $absolute): string
    {
        return $view->url(
            $lang === 'fr' ? 'site/iwac-salle-de-lecture' : 'site/iwac-reading-room',
            ['site-slug' => $slug, 'room' => $room->id],
            ['force_canonical' => $absolute]
        );
    }

    /** A count as each language writes it: « 6 805 », “6,805”. The space is a narrow one that no line breaks at. */
    public function count(PhpRenderer $view, int $count): string
    {
        return number_format($count, 0, '', $this->language($view) === 'fr' ? "\u{202f}" : ',');
    }

    /** A picture of the room: « jour » or « nuit », wide by default. */
    public function picture(PhpRenderer $view, Room $room, string $light, bool $wide = true): string
    {
        return (string) $view->assetUrl(
            "rooms/{$room->id}/img/apercu-{$light}" . ($wide ? '-large' : '') . '.webp',
            'IwacReadingRooms'
        );
    }

    /** The site's icon, which core adds in the event a theme's layout fires; empty when there is none. */
    public function icon(PhpRenderer $view): string
    {
        $id = $view->siteSetting('favicon') ?: $view->setting('favicon');
        $asset = is_numeric($id) ? $view->api()->searchOne('assets', ['id' => $id])->getContent() : null;
        return $asset ? (string) $asset->assetUrl() : '';
    }

    /** The engine: the build a release carries, or the sources in a checkout that has none. */
    public function engine(PhpRenderer $view): string
    {
        return (string) $view->assetUrl($this->built ? 'dist/app.js' : 'js/app.js', 'IwacReadingRooms');
    }

    /**
     * @param bool $embedded inside the block's frame
     * @param bool $list start with the list, without the drawing
     *
     * @return array<string, mixed>
     */
    public function settings(
        PhpRenderer $view,
        SiteRepresentation $site,
        Room $room,
        bool $embedded,
        bool $list
    ): array {
        $lang = $this->language($view);
        $elsewhere = $this->collection['sites'][$lang];
        $records = $this->records($view, $site, $room);
        $others = [];
        foreach ($this->rooms->all() as $other) {
            if ($other->id !== $room->id) {
                $others[] = ['id' => $other->id, 'title' => $other->place($lang), 'url' => $this->url($view, $site, $other)];
            }
        }
        return [
            'lang' => $lang,
            'room' => $room->id,
            'assets' => $view->basePath('modules/IwacReadingRooms/asset/'),
            'version' => $this->version,
            'images' => 'omeka',
            'files' => $this->collection['files'],
            'iiif' => $this->collection['iiif'],
            'records' => $records['base'] ?? $elsewhere['records'],
            'recordKey' => $records['key'] ?? 'identifier',
            'home' => $site->siteUrl(),
            'page' => $this->url($view, $site, $room),
            'search' => $records === null ? $elsewhere['search'] : $this->search($view, $site, $lang),
            'rooms' => $others,
            'embedded' => $embedded,
            'list' => $list,
        ];
    }

    /**
     * How this site writes the address of a record, learnt from a document of
     * the room: by identifier where IWAC-SEO is active, else by number. Null
     * when this Omeka does not hold that document.
     *
     * @return array{base: string, key: string}|null
     */
    private function records(PhpRenderer $view, SiteRepresentation $site, Room $room): ?array
    {
        $item = $view->api()->searchOne('items', ['id' => $room->first['id']])->getContent();
        $identifiers = $item ? $item->value('dcterms:identifier', ['all' => true]) : [];
        if (!in_array($room->first['identifier'], array_map('strval', $identifiers), true)) {
            return null;
        }
        $url = $item->siteUrl($site->slug());
        return [
            'base' => substr($url, 0, (int) strrpos($url, '/') + 1),
            'key' => str_ends_with($url, '/' . $room->first['identifier']) ? 'identifier' : 'id',
        ];
    }

    /** The site's search page, from the IwacSearch module; empty without it, and the links to a search are then not printed. */
    private function search(PhpRenderer $view, SiteRepresentation $site, string $lang): string
    {
        try {
            return $view->url(
                $lang === 'fr' ? 'site/iwac-recherche' : 'site/iwac-search',
                ['site-slug' => $site->slug()]
            );
        } catch (RouterException) {
            return '';
        }
    }
}
