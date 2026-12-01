<?php
// Define all routes manually
$routes = [
    // Dashboard
    'dashboard' => [
        'type' => 'file',
        'file' => 'dashboard.php'
    ],
    
    // Childs
    'child/child1' => [
        'type' => 'file',
        'file' => 'child/child1.php'
    ],
    'child/child2' => [
        'type' => 'file',
        'file' => 'child/child2.php'
    ],
    
    // Teams
    'team/team1' => [
        'type' => 'file',
        'file' => 'team/team1.php'
    ],
    'team/team2' => [
        'type' => 'file',
        'file' => 'team/team2.php'
    ],
    'team/team3' => [
        'type' => 'file',
        'file' => 'team/team3.php'
    ],
    'team/team4' => [
        'type' => 'file',
        'file' => 'team/team4.php'
    ],
    
    // System
    'system/update' => [
        'type' => 'ajax',
        'file' => 'system/update.php'
    ]
];