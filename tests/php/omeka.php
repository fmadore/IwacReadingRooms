<?php

declare(strict_types=1);

/**
 * Just enough of Omeka and Laminas to print the module's templates without an
 * installation. tests/omeka runs the same templates inside the real one.
 *
 * phpcs:disable PSR1.Classes.ClassDeclaration.MultipleClasses
 * phpcs:disable PSR1.Files.SideEffects
 */

namespace Laminas\Router\Exception {
    interface ExceptionInterface
    {
    }

    class RuntimeException extends \RuntimeException implements ExceptionInterface
    {
    }
}

namespace Omeka\Api\Representation {
    class SiteRepresentation
    {
        public function __construct(private string $slug, private string $title)
        {
        }

        public function slug(): string
        {
            return $this->slug;
        }

        public function title(): string
        {
            return $this->title;
        }

        public function siteUrl(): string
        {
            return "/s/{$this->slug}";
        }
    }
}

namespace Laminas\View\Renderer {
    /**
     * The helpers the templates and RoomPage call, answering as Omeka's do.
     */
    class PhpRenderer
    {
        /**
         * @param array<string, string> $routes route name => path, with its :parameters
         * @param array<string, string> $messages the catalogue of the site's language
         */
        public function __construct(
            private string $locale,
            private array $routes,
            private array $messages = [],
            private ?object $item = null
        ) {
        }

        public function lang(): string
        {
            return $this->locale;
        }

        public function translate(string $message): string
        {
            return $this->messages[$message] ?? $message;
        }

        public function escapeHtml(string $text): string
        {
            return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        }

        public function escapeHtmlAttr(string $text): string
        {
            return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        }

        public function basePath(string $file): string
        {
            return '/' . $file;
        }

        public function serverUrl(string $path): string
        {
            return 'https://example.org' . $path;
        }

        public function assetUrl(string $file, string $module, bool $override = false, bool $versioned = true): string
        {
            return "/modules/{$module}/asset/{$file}" . ($versioned ? '?v=0.0.0' : '');
        }

        /**
         * @param array<string, string> $params
         * @param array<string, bool> $options
         */
        public function url(string $name, array $params, array $options = []): string
        {
            if (!isset($this->routes[$name])) {
                throw new \Laminas\Router\Exception\RuntimeException("Route with name \"{$name}\" not found");
            }
            $path = strtr($this->routes[$name], array_combine(
                array_map(static fn (string $key): string => ":{$key}", array_keys($params)),
                array_values($params)
            ));
            return ($options['force_canonical'] ?? false) ? $this->serverUrl($path) : $path;
        }

        public function setting(string $name): ?string
        {
            return null;
        }

        public function siteSetting(string $name): ?string
        {
            return null;
        }

        /** The API helper and its response, in one: searchOne()->getContent() is the item given, or null. */
        public function api(): object
        {
            return new class ($this->item) {
                public function __construct(private ?object $item)
                {
                }

                /**
                 * @param array<string, mixed> $query
                 */
                public function searchOne(string $resource, array $query): self
                {
                    return $this;
                }

                public function getContent(): ?object
                {
                    return $this->item;
                }
            };
        }

        /**
         * @param array<string, mixed> $variables
         */
        public function render(string $template, array $variables): string
        {
            return (function (string $__template, array $__variables): string {
                extract($__variables);
                ob_start();
                include $__template;
                return (string) ob_get_clean();
            })->call($this, dirname(__DIR__, 2) . "/view/{$template}.phtml", $variables);
        }
    }
}
