<?php
$versionFile = __DIR__ . '/version.json';
$logsFile    = __DIR__ . '/update_logs.json';
$filesList   = __DIR__ . '/updated_files.json';
$remoteUrl   = 'https://j-store.pk/isc-updates/latest.json';

$current = file_exists($versionFile) ? json_decode(file_get_contents($versionFile), true)['version'] : '0.0.0';
$remote  = json_decode(file_get_contents($remoteUrl), true);

$latest  = $remote['version'] ?? '0.0.0';
$changes = $remote['changes'] ?? [];

$updateAvailable = version_compare($latest, $current, '>');

// Get last update details
$lastUpdate = file_exists($filesList) ? json_decode(file_get_contents($filesList), true) : null;

if (!$updateAvailable) {
    echo 'already up to date';
} else {
    $logs = file_exists($logsFile) ? json_decode(file_get_contents($logsFile), true) : [];
    ?>
    <link rel="stylesheet" type="text/css" href="system/css/update.css">
    <title>Dashboard</title>
    <div id="update-page">
        <div class="page-header">
            <h1>Dashboard</h1>
        </div>
        <div class="page-content">
            <div class="update_logs">
                <button id="do-update" class="btn btn-primery">Update Now</button>
                <h4><?= $remote['version'] ?> – <?= $remote['date'] ?> <span></span></h4>
                <?php if($changes): ?>
                    <ul>
                        <?php foreach($changes as $c): ?>
                            <li><?= htmlspecialchars($c) ?></li>
                        <?php endforeach; ?>
                    </ul>
                <?php endif; ?>
                
                
                <?php if($logs): ?>
                    <?php foreach(array_reverse($logs) as $log): ?>
                        <h4>
                            <?= htmlspecialchars($log['version'] ?? ($log['to'] ?? 'Unknown Version')) ?>
                            –
                            <?= htmlspecialchars($log['date'] ?? '') ?>
                        </h4>
                        <ul>
                        <?php foreach($log['changes'] as $c): ?>
                            <li><?= htmlspecialchars($c) ?></li>
                        <?php endforeach; ?>
                    </ul>
                    <?php endforeach; ?>
                <?php endif; ?>
            </div>
        </div>
    </div>
    <script>
    const updatePage = document.getElementById('update-page');
    
    if (updatePage) {
        const updateBtn = updatePage.querySelector('#do-update');
        let isUpdating = false;
        
        if (updateBtn) {
            updateBtn.onclick = function() {
                if (isUpdating) return;
                isUpdating = true;
                
                showAlert('Update started. Please wait...', 'info');
                updateBtn.disabled = true;
                updateBtn.textContent = 'Updating...';
                
                fetch('system/run_update.php', { method: 'POST' })
                    .then(response => response.json())
                    .then(data => {
                        if (data.status === 'success') {
                            showAlert(`Update successful! ${data.total_updated} files updated.`, 'success');
                            setTimeout(() => location.reload(), 2000);
                        } else {
                            showAlert('Update failed: ' + data.message, 'error');
                            isUpdating = false;
                            updateBtn.disabled = false;
                            updateBtn.textContent = 'Update Now';
                        }
                    })
                    .catch(err => {
                        showAlert('Update failed: ' + err, 'error');
                        isUpdating = false;
                        updateBtn.disabled = false;
                        updateBtn.textContent = 'Update Now';
                    });
            };
        }
    }
    </script>
    <?php 
}
?>