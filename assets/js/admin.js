(function($) {
    "use strict";
    
    // ==================== CONFIGURATION ====================
    const config = {
        loadingClass: 'loading',
        activeClass: 'active',
        openClass: 'open'
    };
    
    // ==================== STATE MANAGEMENT ====================
    let currentRequest = null;
    let currentPage = '';
    let currentUrl = '';
    
    function clearHoverState() {
        const aside = document.querySelector('.app-aside');
        const sidebar = document.querySelector('.sidebar');

        // Remove all hover clones
        aside?.querySelectorAll('.hover-clone').forEach(el => el.remove());

        // Remove hover class from all li
        sidebar?.querySelectorAll('li.hover').forEach(li => li.classList.remove('hover'));
    }
    
    // ==================== TOP LOADER ====================
    const TopLoader = {
        bar: $('#top-loader .bar'),
        current: 0,
        real: 0,
        simulated: 0,
        interval: null,
        
        start: function() {
            if (!this.bar.length) return;
            
            this.reset();
            $('#top-loader').addClass('active');
            this.interval = setInterval(() => {
                this.simulated += 1;
                if (this.simulated <= 90) {
                    this.update(Math.max(this.real, this.simulated));
                }
            }, 100);
        },
        
        update: function(percent) {
            this.current = Math.min(100, percent);
            this.bar.css('width', this.current + '%');
        },
        
        complete: function() {
            if (!this.bar.length) return;
            
            clearInterval(this.interval);
            this.update(100);
            
            setTimeout(() => {
                this.bar.css('width', '0%');
                $('#top-loader').removeClass('active');
            }, 300);
        },
        
        reset: function() {
            this.current = 0;
            this.real = 0;
            this.simulated = 0;
            this.bar.css('width', '0%');
        }
    };
    
    // ==================== MENU MANAGEMENT ====================
    function clearActiveMenu() {
        $('.main-navigation-menu li').removeClass(config.activeClass + ' ' + config.openClass);
        $('.main-navigation-menu a').removeClass(config.activeClass);
        $('.main-navigation-menu .sub-menu').removeClass(config.openClass)
    }
    
    function setActiveMenu(url) {
        if (!url) return;
        clearActiveMenu();

        let $foundLink = null;

        $('.main-navigation-menu a.ajax-link').each(function() {
            const href = $(this).attr('href');
            if (href && url.includes(href)) {
                $foundLink = $(this);
                return false; // break
            }
        });

        if (!$foundLink || $foundLink.length === 0) return;

        $foundLink.addClass(config.activeClass);

        let $currentLi = $foundLink.closest('li');
        while ($currentLi.length > 0) {
            $currentLi.addClass(config.activeClass + ' ' + config.openClass);
            const $subMenu = $currentLi.find('> .sub-menu');
            if ($subMenu.length) $subMenu.addClass(config.openClass).show();
            $currentLi = $currentLi.parent().closest('li');
        }

        $foundLink.closest('.has-submenu').addClass(config.openClass);
    }

    
    // ==================== PAGE LOADING ====================
    function loadPage(url, updateHistory) {
        if (!url) return;

        const cleanUrl = url.split('#')[0];
        
        // Cancel previous request
        if (currentRequest && currentRequest.readyState !== 4) {
            currentRequest.abort();
        }
        
        // Update current state
        currentUrl = url;
        clearHoverState();
        
        // Show loading
        $('.wrap-content').addClass(config.loadingClass);
        TopLoader.start();
        
        // Close sidebar on mobile
        if ($(window).width() < 992) {
            $('.sidebar-fixed').removeClass('app-sidebar-show');
        }
        
        // Close settings menu
        $('.setting-menu-collapse').removeClass(config.openClass);
        
        // Make AJAX request
        currentRequest = $.ajax({
            url: cleanUrl,
            type: 'GET',
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            },
            xhr: function() {
                const xhr = new window.XMLHttpRequest();
                xhr.addEventListener('progress', function(evt) {
                    if (evt.lengthComputable) {
                        TopLoader.real = Math.round((evt.loaded / evt.total) * 100);
                        TopLoader.update(TopLoader.real);
                    }
                });
                return xhr;
            },
            success: function(response) {
                TopLoader.complete();
                
                const $content = $(response).find('.ajax-page-content').length 
                                 ? $(response).find('.ajax-page-content') 
                                 : $(response);
                
                $('.wrap-content').html($content.html());

                // Update menu using URL
                setActiveMenu(url);

                if (updateHistory !== false) {
                    history.pushState({ url: url }, '', url);
                }
                
                $('html, body').animate({ scrollTop: 0 }, 300);
            },
            error: function(xhr, status, error) {
                TopLoader.complete();
                if (status !== 'abort') {
                    showAlert('Error loading page: ' + error, 'error');
                    console.error('Page load error:', error);
                }
            },
            complete: function() {
                $('.wrap-content').removeClass(config.loadingClass);
                currentRequest = null;
            }
        });
    }
    
    function processAjaxResponse(response, url, updateHistory) {
        // Check if response is AJAX content
        if ($(response).find('.ajax-page-content').length > 0 || 
            $(response).filter('.ajax-page-content').length > 0) {
            
            const $content = $(response).find('.ajax-page-content').length ? 
                           $(response).find('.ajax-page-content') : 
                           $(response).filter('.ajax-page-content');
            
            // Update content
            $('.wrap-content').html($content.html());
            
            // Load CSS from response
            $(response).filter('link[rel="stylesheet"]').each(function() {
                const href = $(this).attr('href');
                if (href && $('link[href="' + href + '"]').length === 0) {
                    $('head').append($(this).clone());
                }
            });
            
            // Load styles from response
            $(response).filter('style').each(function() {
                const styleContent = $(this).html();
                if (styleContent && $('style:contains("' + styleContent + '")').length === 0) {
                    $('head').append($(this).clone());
                }
            });
            
            // Execute scripts from response
            $(response).filter('script').each(function() {
                if ($(this).attr('src')) {
                    // External script
                    const src = $(this).attr('src');
                    if ($('script[src="' + src + '"]').length === 0) {
                        $('body').append($(this).clone());
                    }
                } else {
                    // Inline script
                    try {
                        eval($(this).html());
                    } catch (e) {
                        console.error('Script error:', e);
                    }
                }
            });
        } else {
            // Full page response
            $('.wrap-content').html(response);
        }
        
        // Update browser history
        if (updateHistory !== false) {
            history.pushState({ url: url }, '', url);
        }
        
        // Scroll to top
        $('html, body').animate({ scrollTop: 0 }, 300);
        
        // Update title if available
        const titleMatch = response.match(/<title>(.*?)<\/title>/i);
        if (titleMatch && titleMatch[1]) {
            document.title = titleMatch[1];
        }
        
        // Trigger custom event
        $(document).trigger('pageLoaded', { url: url });
    }
    
    // ==================== SIDEBAR TOGGLE ====================
    function toggleSidebar(e) {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        clearHoverState();
        const $sidebarFixed = $('.sidebar-fixed');
        if (!$sidebarFixed.length) return;
        if ($(window).width() >= 992) {
            const $sidebarInner = $sidebarFixed.find('.sidebar');
            const isClosed = $sidebarFixed.hasClass('app-sidebar-closed');
            
            if (isClosed) {
                $sidebarFixed.removeClass('app-sidebar-closed');
                $sidebarInner.addClass('app-sidebar-animate');
                setTimeout(() => {
                    $sidebarInner.removeClass('app-sidebar-animate');
                }, 150);
            } else {
                $sidebarFixed.addClass('app-sidebar-closed');
            }
            
            $sidebarFixed.removeClass('app-sidebar-show');
        } else {
            $sidebarFixed.toggleClass('app-sidebar-show');
            $sidebarFixed.removeClass('app-sidebar-closed');
        }
    }
    
    // ==================== EVENT HANDLERS ====================
    $(document).on('click', 'a.ajax-link', function(e) {
        e.preventDefault();
        const href = $(this).attr('href');
        loadPage(href, true);
        
        // Close sidebar on mobile
        if ($(window).width() < 992) {
            $('.sidebar-fixed').removeClass('app-sidebar-show');
        }
    });
    

    document.querySelectorAll('.sidebar-toggler, .mobile-menu-toggle').forEach(btn => {
        // Click to toggle sidebar
        btn.addEventListener('click', toggleSidebar);

        // Mouse enter: clear hover if sidebar is closed
        btn.addEventListener('mouseenter', () => {
            if (document.querySelector('.sidebar-fixed').classList.contains('app-sidebar-closed')) {
                clearHoverState(); // this will remove hover clones & submenus
            }
        });
    });

    
    $(document).on('click', '.has-submenu', function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        const $li = $(this).closest('li');
        
        // If this menu is already active, don't close it
        if ($li.hasClass(config.activeClass)) {
            return;
        }
        
        const $subMenu = $li.find('> .sub-menu');
        if (!$subMenu.length) return;
        
        const isOpen = $li.hasClass(config.openClass);
        
        // Close other open menus at same level (only if they're not active)
        $li.siblings('.open').not('.active').each(function() {
            const $siblingLi = $(this);
            if (!$siblingLi.hasClass(config.activeClass)) {
                $siblingLi.removeClass(config.openClass)
                    .find('> .sub-menu').removeClass(config.openClass).hide();
            }
        });
        
        // Toggle current menu (but don't close if it's active)
        if ($li.hasClass(config.activeClass)) {
            // Keep it open if active
            $li.addClass(config.openClass);
            $subMenu.addClass(config.openClass).show();
        } else {
            // Toggle normally if not active
            $li.toggleClass(config.openClass, !isOpen);
            $subMenu.toggleClass(config.openClass, !isOpen).toggle(!isOpen);
        }
    });
    
    $(document).on('click', '.go-top', function(e) {
        e.preventDefault();
        $('html, body').animate({ scrollTop: 0 }, 500);
    });
    
    $(document).on('click', '.setting-menu-toggler', function(e) {
        e.preventDefault();
        e.stopPropagation();
        $('.setting-menu-collapse').toggleClass(config.openClass);
    });
    
    // Close settings menu when clicking outside
    $(document).on('click', function(e) {
        if (!$(e.target).closest('.setting-menu-toggler').length && 
            !$(e.target).closest('.setting-menu-collapse').length) {
            $('.setting-menu-collapse').removeClass(config.openClass);
        }
        
        // Close sidebar on mobile when clicking outside
        if ($(window).width() < 992) {
            const $sidebarFixed = $('.sidebar-fixed');
            if (!$sidebarFixed.is(e.target) && 
                $sidebarFixed.has(e.target).length === 0 &&
                !$(e.target).closest('.sidebar-toggler, .mobile-menu-toggle').length) {
                $sidebarFixed.removeClass('app-sidebar-show');
            }
        }
    });
    
    // Prevent settings menu from closing when clicking inside
    $(document).on('click', '.setting-menu-collapse', function(e) {
        e.stopPropagation();
    });
    
    // Handle browser back/forward
    $(window).on('popstate', function(e) {
        if (e.originalEvent.state && e.originalEvent.state.url) {
            loadPage(e.originalEvent.state.url, false);
        } else {
            let currentUrl = window.location.href.split('#')[0];
            loadPage(currentUrl, false);
        }
    });
    
    // Handle window resize
    $(window).on('resize', function() {
        const $sidebarFixed = $('.sidebar-fixed');
        if ($(this).width() >= 992) {
            $sidebarFixed.removeClass('app-sidebar-show');
        } else {
            $sidebarFixed.removeClass('app-sidebar-closed');
        }
    });
    
    // ==================== GLOBAL FUNCTIONS ====================
    window.showAlert = function(message, type, timeout) {
        const alertType = type || 'info';
        const alertTimeout = timeout || 3000;
        
        const $container = $('#global-alert-container');
        if (!$container.length) return;
        
        const $alert = $('<div>', {
            'class': 'global-alert ' + alertType,
            'text': message
        });
        
        $container.append($alert);
        
        // Trigger animation
        setTimeout(() => {
            $alert.addClass('show');
        }, 10);
        
        // Auto remove
        setTimeout(() => {
            $alert.removeClass('show');
            setTimeout(() => {
                $alert.remove();
            }, 300);
        }, alertTimeout);
    };
    
    // Expose loadPage globally
    window.loadPage = loadPage;
    
    // ==================== SIDEBAR HOVER (FIXED) ====================
    function enableSidebarHover() {
        const $sidebar = $('.sidebar');
        const $aside = $('.app-aside');
        const $sidebarFixed = $('.sidebar-fixed');
        
        if (!$sidebar.length || !$aside.length || !$sidebarFixed.length) return;
        
        let hoverClone = null;
        let subClones = [];
        let timer = null;
        
        function clearHover() {
            clearTimeout(timer);
            if (hoverClone) $(hoverClone).remove();
            $.each(subClones, function() {
                $(this).remove();
            });
            $('.sidebar li.hover').removeClass('hover');
            hoverClone = null;
            subClones = [];
        }
        
        function showHover($link) {
            clearHover();
            
            const $li = $link.closest('li');
            $li.addClass('hover');
            
            const rect = $link[0].getBoundingClientRect();
            const $inner = $link.find('.item-inner').clone();
            
            if (!$inner.length) return;
            
            if ($li.hasClass(config.activeClass)) $inner.addClass(config.activeClass);
            $inner.addClass('hover-clone');
            
            $inner.css({
                position: 'fixed',
                top: rect.top + 'px',
                left: rect.right + 'px',
                height: rect.height + 'px',
                zIndex: 9999,
            });
            
            $aside.append($inner);
            hoverClone = $inner[0];
            
            // Show submenu if exists
            const $sub = $li.find('> .sub-menu');
            if ($sub.length) {
                const $clone = $sub.clone();
                $clone.addClass('hover-clone');
                
                const viewportHeight = $(window).height();
                const availableSpace = viewportHeight - rect.bottom;
                
                $clone.css({
                    position: 'fixed',
                    left: rect.right + 'px',
                    top: rect.bottom + 'px',
                    maxHeight: availableSpace + 'px',
                    overflowY: 'auto',
                    zIndex: 9998
                });
                
                $aside.append($clone);
                subClones.push($clone[0]);
            }
        }
        
        // Also attach to regular links for consistency
        $sidebar.find('li > a').on('mouseenter', function() {
            if ($(window).width() >= 992 && $sidebarFixed.hasClass('app-sidebar-closed')) {
                    showHover($(this));
            }
        });
        
        $sidebar.on('mouseleave', function() {
            timer = setTimeout(clearHover, 200);
        });
        
        // Clear hover when mouse leaves the clones
        $(document).on('mouseenter', '.hover-clone', function() {
            clearTimeout(timer);
        });
        
        $(document).on('mouseleave', '.hover-clone', function() {
            timer = setTimeout(clearHover, 200);
        });
    }

    
    // ==================== INITIALIZATION ====================
    document.addEventListener('DOMContentLoaded', () => {
        // Set current year
        $('.current-year').text(new Date().getFullYear());

        let currentUrl = window.location.href.split('#')[0];
        setActiveMenu(currentUrl);
        
        // Initialize sidebar hover
        enableSidebarHover();
        
        // Initialize mobile header scroll effect
        if ($('.mobile-header').length) {
            $(window).on('scroll', function() {
                $('.mobile-header').toggleClass('scrolled', $(window).scrollTop() > 10);
            });
        }
        
        // Update check
        const BASE_PATH = $('meta[name="base-path"]').attr('content') || '';
        $.get(BASE_PATH + '/system/check_update.php')
            .done(function(data) {
                if (data && data.update) {
                    $('.setting-menu-toggler').append('<div class="update_theme"></div>');
                    $('.theme_update_li').addClass(config.activeClass);
                }
            })
            .fail(function(error) {
                console.error('Update check failed:', error);
            });
    });
    
})(jQuery);