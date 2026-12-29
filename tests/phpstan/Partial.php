<?php

declare(strict_types=1);

namespace IwacReadingRooms\PHPStan;

/**
 * partial(), as the module calls it. Its own docblock says « a string or itself »:
 * itself is what it returns when it is given nothing.
 */
interface Partial
{
    /**
     * @param array<string, mixed> $values
     */
    public function __invoke(string $name, array $values = []): string;
}
