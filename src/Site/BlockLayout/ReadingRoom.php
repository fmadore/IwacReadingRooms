<?php

declare(strict_types=1);

namespace IwacReadingRooms\Site\BlockLayout;

use IwacReadingRooms\Room\RoomPage;
use IwacReadingRooms\Room\RoomRegistry;
use Laminas\Form\Element;
use Laminas\Form\Form;
use Laminas\View\Renderer\PhpRenderer;
use Omeka\Api\Representation\SitePageBlockRepresentation;
use Omeka\Api\Representation\SitePageRepresentation;
use Omeka\Api\Representation\SiteRepresentation;
use Omeka\Entity\SitePageBlock;
use Omeka\Site\BlockLayout\AbstractBlockLayout;
use Omeka\Site\BlockLayout\TemplateableBlockLayoutInterface;
use Omeka\Stdlib\ErrorStore;
use Omeka\Stdlib\HtmlPurifier;

/**
 * A room in a site page: its picture and a way in. The room opens in the page,
 * in a frame, only when the reader asks for it, so a page with this block costs
 * one picture until then.
 */
class ReadingRoom extends AbstractBlockLayout implements TemplateableBlockLayoutInterface
{
    public function __construct(
        private readonly RoomRegistry $rooms,
        private readonly RoomPage $page,
        private readonly HtmlPurifier $htmlPurifier
    ) {
    }

    public function getLabel(): string
    {
        return 'IWAC Reading Room'; // @translate
    }

    public function onHydrate(SitePageBlock $block, ErrorStore $errorStore): void
    {
        $data = $block->getData();
        $data['heading'] = trim((string) ($data['heading'] ?? ''));
        $data['introduction'] = (string) $this->htmlPurifier->purify((string) ($data['introduction'] ?? ''));
        if ($this->rooms->find((string) ($data['room'] ?? '')) === null) {
            $errorStore->addError('o:data', 'Choose a reading room for the block.'); // @translate
        }
        $block->setData($data);
    }

    public function form(
        PhpRenderer $view,
        SiteRepresentation $site,
        ?SitePageRepresentation $page = null,
        ?SitePageBlockRepresentation $block = null
    ): string {
        $lang = $this->page->language($view);
        $choices = [];
        foreach ($this->rooms->all() as $room) {
            $choices[$room->id] = $room->place($lang);
        }

        $form = new Form();
        $form->add([
            'name' => 'o:block[__blockIndex__][o:data][room]',
            'type' => Element\Select::class,
            'options' => [
                'label' => 'Reading room', // @translate
                'value_options' => $choices,
            ],
        ]);
        $form->add([
            'name' => 'o:block[__blockIndex__][o:data][heading]',
            'type' => Element\Text::class,
            'options' => [
                'label' => 'Heading', // @translate
                'info' => 'Printed above the room. Leave blank if the page already has one.', // @translate
            ],
        ]);
        $form->add([
            'name' => 'o:block[__blockIndex__][o:data][introduction]',
            'type' => Element\Textarea::class,
            'options' => [
                'label' => 'Introduction', // @translate
                'info' => 'Optional text between the heading and the room.', // @translate
            ],
            'attributes' => ['class' => 'block-html full wysiwyg'],
        ]);
        $form->setData([
            'o:block[__blockIndex__][o:data][room]' => $block?->dataValue('room') ?? array_key_first($choices),
            'o:block[__blockIndex__][o:data][heading]' => $block?->dataValue('heading') ?? '',
            'o:block[__blockIndex__][o:data][introduction]' => $block?->dataValue('introduction') ?? '',
        ]);

        return $view->formCollection($form);
    }

    public function prepareRender(PhpRenderer $view): void
    {
        $view->headLink()->appendStylesheet($view->assetUrl('css/block.css', 'IwacReadingRooms'));
        $view->headScript()->appendFile(
            $view->assetUrl('js/block.js', 'IwacReadingRooms'),
            'text/javascript',
            ['defer' => true]
        );
    }

    /**
     * @param string $templateViewScript
     */
    public function render(
        PhpRenderer $view,
        SitePageBlockRepresentation $block,
        $templateViewScript = 'common/block-layout/iwac-reading-room'
    ): string {
        $room = $this->rooms->find((string) $block->dataValue('room'));
        if ($room === null) {
            // A room that a later version of the module no longer has: the rest of the page still renders.
            return '';
        }
        return $view->partial($templateViewScript, [
            'block' => $block,
            'site' => $view->currentSite(),
            'room' => $room,
            'page' => $this->page,
            'heading' => (string) $block->dataValue('heading', ''),
            'introduction' => (string) $block->dataValue('introduction', ''),
        ]);
    }

    /** What the site's own search finds this block by. */
    public function getFulltextText(PhpRenderer $view, SitePageBlockRepresentation $block): string
    {
        $room = $this->rooms->find((string) $block->dataValue('room'));
        $lang = $this->page->language($view);
        $text = implode("\n", array_filter([
            (string) $block->dataValue('heading', ''),
            (string) $block->dataValue('introduction', ''),
            $room?->place($lang),
            $room?->summary($lang),
        ]));
        return html_entity_decode(strip_tags($text), ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
    }
}
