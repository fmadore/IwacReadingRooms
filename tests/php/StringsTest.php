<?php

declare(strict_types=1);

namespace IwacReadingRooms\Test;

use PHPUnit\Framework\TestCase;

final class StringsTest extends TestCase
{
    public function testEveryStringIsTranslatedAndTheCatalogueCompiled(): void
    {
        exec(escapeshellarg(PHP_BINARY) . ' ' . escapeshellarg(dirname(__DIR__, 2) . '/scripts/strings.php') . ' --check 2>&1', $output, $code);
        self::assertSame(0, $code, implode("\n", $output));
    }
}
