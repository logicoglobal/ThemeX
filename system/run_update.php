<?php
set_time_limit(0);
header('Content-Type: application/json');

$root        = realpath(__DIR__ . '/../');
$systemDir  = $root . '/system';
$versionFile= $systemDir . '/version.json';
$logsFile   = $systemDir . '/update_logs.json';
$backupRoot = $root . '/_backups'; // Changed to plural
$filesList  = $systemDir . '/updated_files.json';

$response = ['status'=>'error','message'=>'Unknown error'];

// Create backups directory if doesn't exist
if (!is_dir($backupRoot)){
    mkdir($backupRoot, 0755, true);
}

/* ---------------- HELPERS ---------------- */

function deleteDir($dir){
    if (!is_dir($dir)) return;
    foreach (scandir($dir) as $f){
        if ($f === '.' || $f === '..') continue;
        $p = "$dir/$f";
        is_dir($p) ? deleteDir($p) : unlink($p);
    }
    rmdir($dir);
}

function scanFiles($dir, $baseDir = null, $skip = []){
    $files = [];
    if ($baseDir === null) $baseDir = $dir;
    
    foreach (scandir($dir) as $file){
        if ($file === '.' || $file === '..') continue;
        if (in_array($file, $skip)) continue;
        
        $fullPath = "$dir/$file";
        $relPath = substr($fullPath, strlen($baseDir) + 1);
        
        if (is_dir($fullPath)){
            $files = array_merge($files, scanFiles($fullPath, $baseDir, $skip));
        } else {
            $files[$relPath] = [
                'path' => $relPath,
                'size' => filesize($fullPath),
                'modified' => filemtime($fullPath),
                'hash' => md5_file($fullPath)
            ];
        }
    }
    return $files;
}

function copyFile($src, $dst){
    // Ensure destination directory exists
    $dstDir = dirname($dst);
    if (!is_dir($dstDir)){
        if (!mkdir($dstDir, 0755, true)){
            throw new Exception("Cannot create directory: " . $dstDir);
        }
    }
    
    if (!copy($src, $dst)){
        throw new Exception("Failed copying: $src to $dst");
    }
}

function backupFiles($files, $sourceDir, $backupDir){
    foreach ($files as $relPath => $fileInfo){
        $srcPath = "$sourceDir/$relPath";
        $backupPath = "$backupDir/$relPath";
        
        if (file_exists($srcPath)){
            copyFile($srcPath, $backupPath);
        }
    }
}

function restoreFromBackup($backupDir, $targetDir, $files){
    foreach ($files as $relPath){
        $backupPath = "$backupDir/$relPath";
        $targetPath = "$targetDir/$relPath";
        
        if (file_exists($backupPath)){
            // Ensure target directory exists
            $targetFileDir = dirname($targetPath);
            if (!is_dir($targetFileDir)){
                mkdir($targetFileDir, 0755, true);
            }
            
            if (file_exists($targetPath)){
                // Delete current file first
                unlink($targetPath);
            }
            copyFile($backupPath, $targetPath);
        }
    }
}

function cleanupOldBackups($backupRoot, $maxBackups = 10){
    if (!is_dir($backupRoot)) return;
    
    $backups = [];
    foreach (scandir($backupRoot) as $item){
        if ($item === '.' || $item === '..') continue;
        $backupPath = "$backupRoot/$item";
        if (is_dir($backupPath)){
            $backups[$item] = filemtime($backupPath);
        }
    }
    
    // Sort by timestamp (oldest first)
    asort($backups);
    
    // Keep only latest $maxBackups
    $backupCount = count($backups);
    if ($backupCount > $maxBackups){
        $toDelete = array_slice(array_keys($backups), 0, $backupCount - $maxBackups);
        foreach ($toDelete as $backupDir){
            deleteDir("$backupRoot/$backupDir");
        }
    }
}

/* ---------------- MAIN ---------------- */

try {

    if (!class_exists('ZipArchive')) throw new Exception("ZIP extension missing");
    if (!is_writable($root)) throw new Exception("Root not writable");

    $currentVersion = file_exists($versionFile)
        ? json_decode(file_get_contents($versionFile), true)['version']
        : '0.0.0';

    /* ---- FETCH REMOTE INFO ---- */
    $info = json_decode(file_get_contents(
        'https://j-store.pk/isc-updates/latest.json'
    ), true);

    if (!$info || empty($info['version']) || empty($info['zip'])){
        throw new Exception("Invalid update info");
    }

    if (version_compare($info['version'], $currentVersion, '<=')){
        throw new Exception("Already on latest version");
    }

    /* ---- LOG START ---- */
    $logs = file_exists($logsFile) ? json_decode(file_get_contents($logsFile), true) : [];
    $logs[] = [
        'date'=>date('Y-m-d H:i:s'),
        'from'=>$currentVersion,
        'to'=>$info['version'],
        'status'=>'running'
    ];
    file_put_contents($logsFile, json_encode($logs, JSON_PRETTY_PRINT));

    /* ---- DOWNLOAD ZIP ---- */
    $zipFile = "$root/update.zip";
    $zipContent = file_get_contents($info['zip']);
    if ($zipContent === false){
        throw new Exception("ZIP download failed");
    }
    if (!file_put_contents($zipFile, $zipContent)){
        throw new Exception("ZIP save failed");
    }

    /* ---- EXTRACT ---- */
    $tmp = "$root/_tmp_update";
    deleteDir($tmp);
    mkdir($tmp, 0755, true);

    $zip = new ZipArchive;
    if ($zip->open($zipFile) !== true) throw new Exception("ZIP open failed");
    $zip->extractTo($tmp);
    $zip->close();

    /* ---- DETECT REAL SOURCE ---- */
    $scan = array_values(array_diff(scandir($tmp), ['.','..']));
    $source = (count($scan) === 1 && is_dir("$tmp/{$scan[0]}")) ? "$tmp/{$scan[0]}" : $tmp;

    /* ---- SCAN CURRENT FILES ---- */
    $skipScan = ['_backups', '_tmp_update', 'update.zip', '.git', 'node_modules', 'vendor'];
    $currentFiles = scanFiles($root, $root, $skipScan);
    
    /* ---- SCAN UPDATE FILES ---- */
    $updateFiles = scanFiles($source, $source, []);
    
    /* ---- FIND CHANGED/NEW FILES ---- */
    $changedFiles = [];
    $newFiles = [];
    
    foreach ($updateFiles as $relPath => $updateFile){
        $destPath = "$root/$relPath";
        
        if (!file_exists($destPath)){
            // New file
            $newFiles[$relPath] = $updateFile;
        } else {
            // Check if file changed
            $currentHash = md5_file($destPath);
            if ($currentHash !== $updateFile['hash']){
                $changedFiles[$relPath] = $updateFile;
            }
        }
    }
    
    /* ---- CREATE UNIQUE BACKUP DIRECTORY ---- */
    $timestamp = date('Y-m-d_H-i-s');
    $backupDir = "$backupRoot/backup_{$timestamp}_v{$currentVersion}_to_v{$info['version']}";
    
    $allFilesToUpdate = array_merge(array_keys($changedFiles), array_keys($newFiles));
    
    if ($allFilesToUpdate){
        // Create unique backup directory
        mkdir($backupDir, 0755, true);
        
        // Create backup info file
        $backupInfo = [
            'backup_date' => date('Y-m-d H:i:s'),
            'timestamp' => $timestamp,
            'from_version' => $currentVersion,
            'to_version' => $info['version'],
            'changed_files' => array_keys($changedFiles),
            'new_files' => array_keys($newFiles),
            'total_files' => count($allFilesToUpdate)
        ];
        file_put_contents("$backupDir/_backup_info.json", json_encode($backupInfo, JSON_PRETTY_PRINT));
        
        // Backup only changed files
        if ($changedFiles){
            backupFiles($changedFiles, $root, $backupDir);
        }
        
        /* ---- UPDATE FILES ---- */
        $updatedFiles = [];
        
        // Update changed files
        foreach ($changedFiles as $relPath => $fileInfo){
            $srcPath = "$source/$relPath";
            $dstPath = "$root/$relPath";
            
            // Create directory if doesn't exist
            $dstDir = dirname($dstPath);
            if (!is_dir($dstDir)){
                mkdir($dstDir, 0755, true);
            }
            
            copyFile($srcPath, $dstPath);
            $updatedFiles[] = $relPath;
        }
        
        // Copy new files
        foreach ($newFiles as $relPath => $fileInfo){
            $srcPath = "$source/$relPath";
            $dstPath = "$root/$relPath";
            
            // Create directory if doesn't exist
            $dstDir = dirname($dstPath);
            if (!is_dir($dstDir)){
                mkdir($dstDir, 0755, true);
            }
            
            copyFile($srcPath, $dstPath);
            $updatedFiles[] = $relPath;
        }
        
        /* ---- SAVE UPDATE DETAILS ---- */
        $updateDetails = [
            'version' => $info['version'],
            'date' => date('Y-m-d H:i:s'),
            'backup_path' => $backupDir,
            'updated_files' => $updatedFiles,
            'changed_files' => array_keys($changedFiles),
            'new_files' => array_keys($newFiles),
            'changed_count' => count($changedFiles),
            'new_count' => count($newFiles),
            'total_updated' => count($updatedFiles),
            'changes' => $info['changes']
        ];
        file_put_contents($filesList, json_encode($updateDetails, JSON_PRETTY_PRINT));
        
        /* ---- CLEANUP OLD BACKUPS (keep last 10) ---- */
        cleanupOldBackups($backupRoot, 10);
        
    } else {
        // No files to update, just update version
        $updateDetails = [
            'version' => $info['version'],
            'date' => date('Y-m-d H:i:s'),
            'updated_files' => [],
            'changed_count' => 0,
            'new_count' => 0,
            'changes' => $info['changes']
        ];
        file_put_contents($filesList, json_encode($updateDetails, JSON_PRETTY_PRINT));
    }

    /* ---- UPDATE VERSION ---- */
    file_put_contents(
        $versionFile,
        json_encode(['version'=>$info['version']], JSON_PRETTY_PRINT)
    );

    /* ---- CLEANUP ---- */
    deleteDir($tmp);
    if (file_exists($zipFile)) unlink($zipFile);

    if (function_exists('opcache_reset')) opcache_reset();

    /* ---- LOG SUCCESS ---- */
    $logs[count($logs)-1]['status'] = 'done';
    $logs[count($logs)-1]['updated_files'] = $updatedFiles ?? [];
    $logs[count($logs)-1]['changed_count'] = count($changedFiles ?? []);
    $logs[count($logs)-1]['new_count'] = count($newFiles ?? []);
    $logs[count($logs)-1]['total_updated'] = count($updatedFiles ?? []);
    $logs[count($logs)-1]['backup_path'] = $backupDir ?? null;
    file_put_contents($logsFile, json_encode($logs, JSON_PRETTY_PRINT));

    $response = [
        'status'=>'success',
        'message'=>'Update completed successfully',
        'changed_files' => count($changedFiles ?? []),
        'new_files' => count($newFiles ?? []),
        'total_updated' => count($updatedFiles ?? []),
        'backup_path' => $backupDir ?? null,
        'details' => $updateDetails ?? []
    ];

} catch(Exception $e){

    /* ---- ROLLBACK ---- */
    $rollbackStatus = 'not_attempted';
    if (isset($backupDir) && is_dir($backupDir) && isset($changedFiles) && !empty($changedFiles)){
        try {
            // Restore only the files we backed up
            restoreFromBackup($backupDir, $root, array_keys($changedFiles));
            
            // Delete new files that were added during update
            if (isset($newFiles) && !empty($newFiles)){
                foreach (array_keys($newFiles) as $relPath){
                    $filePath = "$root/$relPath";
                    if (file_exists($filePath)){
                        unlink($filePath);
                    }
                }
            }
            $rollbackStatus = 'success';
        } catch (Exception $rollbackEx) {
            // Log rollback error but don't throw
            error_log("Rollback failed: " . $rollbackEx->getMessage());
            $rollbackStatus = 'failed';
        }
    }

    /* ---- UPDATE LOGS WITH ERROR ---- */
    $logs[count($logs)-1]['status']  = 'error';
    $logs[count($logs)-1]['message'] = $e->getMessage();
    $logs[count($logs)-1]['error_time'] = date('Y-m-d H:i:s');
    $logs[count($logs)-1]['rollback_status'] = $rollbackStatus;
    file_put_contents($logsFile, json_encode($logs, JSON_PRETTY_PRINT));

    $response = [
        'status'=>'error',
        'message'=>$e->getMessage(),
        'rollback_status' => $rollbackStatus,
        'rollback_attempted' => (isset($changedFiles) && !empty($changedFiles))
    ];
}

echo json_encode($response);