<?php
function spa_redirect_page($pageName = '')
{
    // Detect AJAX request
    $isAjax = isset($_SERVER['HTTP_X_REQUESTED_WITH']) &&
              strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest';

    if (!$isAjax) {
        // Direct access detected, redirect to SPA URL with ?use=pageName
        if (!empty($pageName)) {
            // Determine protocol and host
            $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? "https://" : "http://";
            $host = $_SERVER['HTTP_HOST'];

            // Determine project root (first folder after host)
            $path = explode('/', trim($_SERVER['SCRIPT_NAME'], '/'));
            $projectRoot = isset($path[0]) ? '/' . $path[0] : '';

            // Build SPA URL
            $redirectUrl = $protocol . $host . $projectRoot . '/?use=' . urlencode($pageName);

            header("Location: $redirectUrl");
            exit();
        }
    }
}

spa_redirect_page('dashboard');
?>

<title>Dashboard</title>
<div id="dashboard-page">
    <div class="page-header">
        <h1>Dashboard</h1>
    </div>
    <div class="page-content">
        <div class="table-wrapper">
        <table>
            <thead>
                <th>Sr#</th>
                <th>Product Name</th>
                <th>Date</th>
                <th>Quantity</th>
                <th>Actions</th>
            </thead>
            <tbody>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
                <tr>
                    <td>1</td>
                    <td>Lorem Ipsume</td>
                    <td>23-12-2025</td>
                    <td>100</td>
                    <td>
                        <a href="#">Edit</a>
                        <a href="#">Delete</a>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
        <div class="mt-10 text-right">
            <a href="team/team2.php" class="ajax-link btn btn-primary">Team2</a>
        </div>
    </div>
</div>