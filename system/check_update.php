<?php
header('Content-Type: application/json');

$local = json_decode(
    file_get_contents(__DIR__ . '/version.json'),
    true
);

$remote = json_decode(
    file_get_contents('https://j-store.pk/isc-updates/latest.json'),
    true
);

$available = version_compare(
    $remote['version'],
    $local['version'],
    '>'
);

echo json_encode([
    'update'  => $available,
    'current' => $local['version'],
    'latest'  => $remote['version']
]);
