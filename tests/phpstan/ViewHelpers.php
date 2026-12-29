<?php

declare(strict_types=1);

namespace IwacReadingRooms\PHPStan;

use PHPStan\Reflection\ClassReflection;
use PHPStan\Reflection\FunctionVariant;
use PHPStan\Reflection\MethodReflection;
use PHPStan\Reflection\MethodsClassReflectionExtension;
use PHPStan\Reflection\ReflectionProvider;
use PHPStan\Type\Generic\TemplateTypeMap;
use PHPStan\Type\ObjectType;

/**
 * Types the helpers the module calls by name, `$view->lang()`: Laminas resolves
 * them through __call(), so PHPStan sees only those PhpRenderer annotates. Each
 * is typed from its real class. Add a row when the module calls another one.
 */
final class ViewHelpers implements MethodsClassReflectionExtension
{
    private const HELPERS = [
        \Laminas\View\Renderer\PhpRenderer::class => [
            'api' => \Omeka\View\Helper\Api::class,
            'assetUrl' => \Omeka\View\Helper\AssetUrl::class,
            'currentSite' => \Omeka\View\Helper\CurrentSite::class,
            'formCollection' => \Laminas\Form\View\Helper\FormCollection::class,
            'lang' => \Omeka\View\Helper\Lang::class,
            'partial' => Partial::class,
            'setting' => \Omeka\View\Helper\Setting::class,
            'siteSetting' => \Omeka\View\Helper\Setting::class,
        ],
        \Laminas\Mvc\Controller\AbstractController::class => [
            'currentSite' => \Omeka\Mvc\Controller\Plugin\CurrentSite::class,
        ],
    ];

    public function __construct(private readonly ReflectionProvider $reflectionProvider)
    {
    }

    public function hasMethod(ClassReflection $classReflection, string $methodName): bool
    {
        return $this->helper($classReflection, $methodName) !== null;
    }

    public function getMethod(ClassReflection $classReflection, string $methodName): MethodReflection
    {
        $helper = $this->reflectionProvider->getClass((string) $this->helper($classReflection, $methodName));
        $variants = $helper->hasNativeMethod('__invoke')
            ? $helper->getNativeMethod('__invoke')->getVariants()
            : [new FunctionVariant(TemplateTypeMap::createEmpty(), null, [], false, new ObjectType($helper->getName()))];
        return new ViewHelper($classReflection, $methodName, $variants);
    }

    private function helper(ClassReflection $class, string $method): ?string
    {
        foreach (self::HELPERS as $owner => $helpers) {
            if (isset($helpers[$method]) && ($class->getName() === $owner || $class->isSubclassOf($owner))) {
                return $helpers[$method];
            }
        }
        return null;
    }
}
