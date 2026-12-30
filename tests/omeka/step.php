<?php

declare(strict_types=1);

/**
 * One step of a module's life, as one request of an administrator: a process of its own.
 *
 *     OMEKA_PATH=… php tests/omeka/step.php install|activate|deactivate|upgrade|uninstall|show <module>
 *
 * Omeka loads the classes of the modules active when it boots, and of no others: Module.php runs
 * alone when an inactive module is installed, upgraded or uninstalled. In the process of render.php
 * the module's classes may already be there, and hide that it needs them.
 *
 * Called by render.php, which has installed Omeka and its first user. Prints the state that results.
 */

[, $action, $id] = $argv + ['', '', ''];
if (!in_array($action, ['install', 'activate', 'deactivate', 'upgrade', 'uninstall', 'show'], true) || $id === '') {
    fwrite(STDERR, "Usage: step.php install|activate|deactivate|upgrade|uninstall|show <module>\n");
    exit(2);
}
$omekaPath = rtrim((string) getenv('OMEKA_PATH'), '/\\');
chdir($omekaPath);
require "{$omekaPath}/bootstrap.php";
error_reporting(E_ALL & ~E_DEPRECATED);

$services = Omeka\Mvc\Application::init(require 'application/config/application.config.php')->getServiceManager();
$user = $services->get('Omeka\EntityManager')->getRepository('Omeka\Entity\User')->findOneBy(['email' => 'test@example.com']);
$services->get('Omeka\AuthenticationService')->getStorage()->write($user);

$modules = $services->get('Omeka\ModuleManager');
$module = $modules->getModule($id);
if (!$module) {
    fwrite(STDERR, "No module {$id} in {$omekaPath}/modules.\n");
    exit(2);
}
if ($action !== 'show') {
    $modules->{$action}($module);
}
echo $module->getState();
