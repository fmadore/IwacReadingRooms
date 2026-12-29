<?php

declare(strict_types=1);

namespace IwacReadingRooms\Controller\Site;

use IwacReadingRooms\Room\RoomPage;
use IwacReadingRooms\Room\RoomRegistry;
use Laminas\Mvc\Controller\AbstractActionController;
use Laminas\View\Model\ViewModel;
use Omeka\Mvc\Exception\NotFoundException;

/**
 * A room on a page of its own. ?embed=1 is the same page inside the block's frame;
 * ?list=1 starts with the list, without the drawing.
 */
class RoomController extends AbstractActionController
{
    public function __construct(
        private readonly RoomRegistry $rooms,
        private readonly RoomPage $page
    ) {
    }

    public function showAction(): ViewModel
    {
        $room = $this->rooms->find((string) $this->params('room'));
        if ($room === null) {
            throw new NotFoundException('No such reading room.');
        }
        $view = new ViewModel([
            'site' => $this->currentSite(),
            'room' => $room,
            'page' => $this->page,
            'embedded' => $this->params()->fromQuery('embed') === '1',
            'list' => $this->params()->fromQuery('list') === '1',
        ]);
        // The room fills the window: the template is the whole page, without the theme's header and footer.
        return $view->setTerminal(true);
    }
}
