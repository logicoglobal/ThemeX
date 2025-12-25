"use strict";

(function () {
    // ==================== UTILITIES ====================
    const $ = (s, p = document) => p.querySelector(s);
    const $$ = (s, p = document) => Array.from(p.querySelectorAll(s));

    // ==================== DOM ELEMENTS ====================
    const sidebarFixed = $('.sidebar-fixed');
    const sidebar = $('.sidebar');
    const aside = $('.app-aside');
    const content = $('.wrap-content');
    const pageLoader = document.getElementById('page-loader');
    const mobileHeader = $('.mobile-header');

    let pageRequest = null;

    // ==================== HELPER FUNCTIONS ====================
    function extractPageName(href) {
        if (!href) return null;
        href = href.split('?')[0].split('#')[0];
        return href.split('/').pop().replace('.php', '');
    }

    function getPageFromURL() {
        return new URLSearchParams(location.search).get('use');
    }

    function closeSidebarOnMobile() {
        if (window.innerWidth < 992) {
            sidebarFixed?.classList.remove('app-sidebar-show');
        }
    }

    function clearHoverState() {
        aside?.querySelectorAll('.hover-clone').forEach(el => el.remove());
        sidebar?.querySelectorAll('li.hover').forEach(li => li.classList.remove('hover'));
    }

    // **NEW FUNCTION: Clear all active menu states**
    function clearActiveMenu() {
        $$('.main-navigation-menu li').forEach(li => {
            li.classList.remove('active', 'open');
            li.querySelector(':scope > .sub-menu')?.classList.remove('open');
        });
        $$('.main-navigation-menu a').forEach(a => {
            a.classList.remove('active');
        });
    }

    // ==================== SIDEBAR TOGGLE ====================
    function toggleSidebar(e) {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        if (!sidebarFixed) return;

        clearHoverState();

        if (window.innerWidth >= 992) {
            const sidebarInner = sidebarFixed.querySelector('.sidebar');
            const isClosed = sidebarFixed.classList.contains('app-sidebar-closed');

            if (isClosed) {
                sidebarFixed.classList.remove('app-sidebar-closed');
                sidebarInner?.classList.add('app-sidebar-animate');
                setTimeout(() => {
                    sidebarInner?.classList.remove('app-sidebar-animate');
                }, 150);
            } else {
                sidebarFixed.classList.add('app-sidebar-closed');
            }

            sidebarFixed.classList.remove('app-sidebar-show');
        } else {
            sidebarFixed.classList.toggle('app-sidebar-show');
            sidebarFixed.classList.remove('app-sidebar-closed');
        }
    }

    // Sidebar toggler event listeners
    $$('.sidebar-toggler, .mobile-menu-toggle').forEach(btn => {
        btn.addEventListener('click', toggleSidebar);
        btn.addEventListener('mouseenter', () => {
            if (sidebarFixed?.classList.contains('app-sidebar-closed')) {
                clearHoverState();
            }
        });
    });

    // ==================== WINDOW RESIZE ====================
    window.addEventListener('resize', () => {
        if (!sidebarFixed) return;
        if (window.innerWidth >= 992) {
            sidebarFixed.classList.remove('app-sidebar-show');
        } else {
            sidebarFixed.classList.remove('app-sidebar-closed');
        }
    });

    // ==================== MENU ACTIVATION ====================
    function setActiveMenu(page) {
        if (!page) return;

        const link = $(`.main-navigation-menu a[href*="${page}"]`);
        if (!link) return;

        $$('.main-navigation-menu li').forEach(li => {
            li.classList.remove('active', 'open');
            li.querySelector(':scope > .sub-menu')?.classList.remove('open');
        });

        link.classList.add('active');

        let li = link.closest('li');
        while (li) {
            li.classList.add('active', 'open');
            li.querySelector(':scope > .sub-menu')?.classList.add('open');
            li = li.parentElement.closest('li');
        }
    }


    class TopLoader {
    constructor() {
        this.bar = document.querySelector('#top-loader .bar');
        this.current = 0;
        this.real = 0;
        this.simulated = 0;
        this.interval = null;
    }

    start() {
        if (!this.bar) return;

        this.reset();
        this.interval = setInterval(() => {
            this.simulated += 1;
            if (this.simulated <= 90) {
                this.update(Math.max(this.real, this.simulated));
            }
        }, 100);
    }

    update(percent) {
        this.current = Math.min(100, percent);
        this.bar.style.width = this.current + '%';
    }

    complete() {
        if (!this.bar) return;

        this.update(100);
        clearInterval(this.interval);

        setTimeout(() => {
            this.bar.style.width = '0%';
        }, 300);
    }

    reset() {
        this.current = 0;
        this.real = 0;
        this.simulated = 0;
        this.bar.style.width = '0%';
    }
}

    

    // ==================== PAGE LOADING ====================
    function loadPage(url, pageName, updateURL = true) {
        if (!content || !url) return;

        if (pageRequest) pageRequest.abort();
        
        // Show loader
        if (pageLoader) {
            pageLoader.classList.add('active');
        }

        const progress = new TopLoader();
        progress.start();

        clearHoverState();
        content.classList.add('loading');

        // Use XMLHttpRequest for progress tracking
        const xhr = new XMLHttpRequest();
        pageRequest = xhr;

        xhr.open('GET', url);
        xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
        xhr.responseType = 'text';

        xhr.addEventListener('progress', (event) => {
            if (event.lengthComputable) {
                progress.real = Math.round((event.loaded / event.total) * 100);
                progress.update(progress.real);
            }
        });

        xhr.addEventListener('load', function() {
            if (xhr.status === 200) {
                progress.complete();
                
                setTimeout(() => {
                    const html = xhr.responseText;
                    const doc = new DOMParser().parseFromString(html, 'text/html');
                    const newContent = doc.querySelector('.wrap-content') || doc.body;


                    // Extract and load CSS files from the loaded page
            const stylesheets = doc.querySelectorAll('link[rel="stylesheet"]');
            stylesheets.forEach(link => {
                const href = link.getAttribute('href');
                if (href && !document.querySelector(`link[href="${href}"]`)) {
                    const newLink = document.createElement('link');
                    newLink.rel = 'stylesheet';
                    newLink.href = href;
                    document.head.appendChild(newLink);
                }
            });
            
            // Extract style tags
            const styleTags = doc.querySelectorAll('style');
            styleTags.forEach(style => {
                if (!document.querySelector(`style[data-source="${style.textContent}"]`)) {
                    const newStyle = document.createElement('style');
                    newStyle.textContent = style.textContent;
                    newStyle.setAttribute('data-source', style.textContent);
                    document.head.appendChild(newStyle);
                }
            });
                    
                    content.innerHTML = '';
                    Array.from(newContent.childNodes).forEach(node => {
                        content.appendChild(node.cloneNode(true));
                    });
                    
                    // Execute scripts
                    content.querySelectorAll('script').forEach(script => {
                        const newScript = document.createElement('script');
                        if (script.src) newScript.src = script.src;
                        if (script.textContent) newScript.textContent = script.textContent;
                        Array.from(script.attributes).forEach(attr => {
                            newScript.setAttribute(attr.name, attr.value);
                        });
                        script.parentNode?.replaceChild(newScript, script);
                    });
                    
                    const newTitle = doc.querySelector('title')?.innerText;
                    if (newTitle) document.title = newTitle;
                    if (pageName) {
                        setActiveMenu(pageName);
                    }
                    if (updateURL) {
                        history.pushState({ url }, '', `?use=${pageName}`);
                    }
                }, 300);
            } else {
                handleError(`HTTP ${xhr.status}`);
            }
        });

        xhr.addEventListener('error', () => {
            handleError('Network Error');
        });

        xhr.addEventListener('loadend', () => {
            content.classList.remove('loading');
            pageRequest = null;
            
            setTimeout(() => {
                if (pageLoader) {
                    pageLoader.classList.remove('active');
                }
                
                if (typeof initPageComponents === 'function') {
                    initPageComponents();
                }
                
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }, 1000);
        });

        function handleError(message) {
            progress.complete();

            content.innerHTML = 
                `<div style="padding:40px;text-align:center;color:#c0392b">
                    <h3>Load Failed</h3><p>${message}</p>
                 </div>`;
        }


        xhr.send();
    }

    // ==================== EVENT DELEGATION ====================
    document.addEventListener('click', e => {
        // AJAX links
        const ajaxLink = e.target.closest('a.ajax-link');
        if (ajaxLink) {
            const href = ajaxLink.getAttribute('href');
            if (!href || href.startsWith('#') || href.startsWith('javascript')) return;

            e.preventDefault();
            loadPage(href, extractPageName(href), true);
            closeSidebarOnMobile();
            return;
        }

        // Close sidebar on mobile when clicking outside
        if (!sidebarFixed || window.innerWidth >= 992) return;
        
        const clickedInsideSidebar = sidebar?.contains(e.target);
        const clickedToggler = e.target.closest('.sidebar-toggler, .mobile-menu-toggle');

        if (!clickedInsideSidebar && !clickedToggler) {
            closeSidebarOnMobile();
        }

        // Go-top buttons
        if (e.target.closest('.go-top')) {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    });

    // ==================== SIDEBAR MENU CLICKS ====================
    sidebar?.addEventListener('click', e => {
        const link = e.target.closest('a');
        if (!link || !sidebar.contains(link)) return;

        const li = link.closest('li');
        if (!li) return;

        const sub = li.querySelector(':scope > .sub-menu');
        if (!sub) return;

        e.preventDefault();

        if (sub.querySelector('li.active')) return;

        const open = li.classList.contains('open');

        li.parentElement.querySelectorAll(':scope > li.open').forEach(sib => {
            if (sib !== li && !sib.classList.contains('active')) {
                sib.classList.remove('open');
                sib.querySelector(':scope > .sub-menu')?.classList.remove('open');
            }
        });

        li.classList.toggle('open', !open);
        sub.classList.toggle('open', !open);
    });

    // ==================== SIDEBAR HOVER ====================
    function enableSidebarHover() {
        if (!sidebar || !aside || !sidebarFixed) return;

        let hoverClone = null;
        let subClones = [];
        let timer = null;

        function clear() {
            clearTimeout(timer);
            hoverClone?.remove();
            subClones.forEach(c => c.remove());
            sidebar.querySelectorAll('li.hover').forEach(li => li.classList.remove('hover'));
            hoverClone = null;
            subClones = [];
        }

        function show(link) {
            clear();

            const li = link.closest('li');
            li.classList.add('hover');

            const rect = li.getBoundingClientRect();

            const inner = link.querySelector('.item-inner')?.cloneNode(true);
            if (!inner) return;
            
            if (li.classList.contains("active")) inner.classList.add("active");
            inner.classList.add('hover-clone');
            
            Object.assign(inner.style, {
                position: 'fixed',
                top: rect.top + 'px',
                left: rect.right + 'px',
                height: rect.height + 'px',
                zIndex: 9999
            });

            aside.appendChild(inner);
            hoverClone = inner;

            const sub = li.querySelector(':scope > .sub-menu');
            if (sub) {
                const clone = sub.cloneNode(true);
                clone.classList.add('hover-clone');
                
                const viewportHeight = window.innerHeight;
                const availableSpace = viewportHeight - rect.bottom;

                Object.assign(clone.style, {
                    position: 'fixed',
                    left: rect.right + 'px',
                    top: rect.bottom + 'px',
                    maxHeight: availableSpace + 'px',
                    overflowY: 'auto',
                    zIndex: 9998
                });

                aside.appendChild(clone);
                subClones.push(clone);
            }
        }

        sidebar.querySelectorAll('li > a').forEach(a => {
            a.addEventListener('mouseenter', () => {
                if (window.innerWidth >= 992 && sidebarFixed.classList.contains('app-sidebar-closed')) {
                    show(a);
                }
            });
        });

        sidebar.addEventListener('mouseleave', () => {
            timer = setTimeout(clear, 200);
        });
    }

    // ==================== HISTORY/POPSTATE ====================
    window.addEventListener('popstate', e => {
        if (e.state?.url) {
            loadPage(e.state.url, extractPageName(e.state.url), false);
        }
    });

    // ==================== SETTINGS MENU ====================
    (function initSettingsMenu() {
        const toggler = $('.setting-menu-toggler');
        const menu = $('.setting-menu-collapse');
        if (!toggler || !menu) return;

        toggler.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            menu.classList.toggle('open');
        });

        menu.addEventListener('click', function (e) {
            const link = e.target.closest('a.ajax-link');
            if (link) {
                e.preventDefault();
                const href = link.getAttribute('href');
                if (!href || href.startsWith('#') || href.startsWith('javascript')) return;
                
                const url = new URL(href, window.location.origin + window.location.pathname).href;
                clearActiveMenu();
                loadPage(url, extractPageName(href), true);
                closeSidebarOnMobile();
                menu.classList.remove('open');
            }
        });

        document.addEventListener('click', function (e) {
            if (!toggler.contains(e.target) && !menu.contains(e.target)) {
                menu.classList.remove('open');
            }
        });

        menu.addEventListener('click', function (e) {
            e.stopPropagation();
        });
    })();

    // ==================== MOBILE HEADER SCROLL ====================
    document.addEventListener('DOMContentLoaded', function() {
        if (!mobileHeader) return;

        window.addEventListener('scroll', function() {
            mobileHeader.classList.toggle('scrolled', window.scrollY > 10);
        });
    });

    // ==================== UPDATE CHECK ====================
    document.addEventListener('DOMContentLoaded', function () {
    fetch('system/check_update.php')
        .then(r => r.json())
        .then(d => {
            const setting_menu = document.querySelector('.setting-menu-toggler');
            const theme_update_li = document.querySelectorAll('.theme_update_li');
            
            // Check if elements exist
            if (!setting_menu || !theme_update_li.length) return;
            
            if (!d.update) {
                // Remove all .theme_update_li elements
                theme_update_li.forEach(el => el.remove());
            } else {
                // Append using insertAdjacentHTML
                setting_menu.insertAdjacentHTML('beforeend', '<div class="update_theme"></div>');
                
                // Add active class to all .theme_update_li elements
                theme_update_li.forEach(el => el.classList.add('active'));
            }
        })
        .catch((error) => {
            console.error('Update check failed:', error);
            // Silently fail if update check fails
        });
});

    window.showAlert = function (message, type = 'info', timeout = 3000) {

    const container = document.getElementById('global-alert-container');
        if (!container) return;

        const alert = document.createElement('div');
        alert.className = `global-alert ${type}`;
        alert.textContent = message;

        container.appendChild(alert);

        // trigger animation
        requestAnimationFrame(() => alert.classList.add('show'));

        setTimeout(() => {
            alert.classList.remove('show');
            setTimeout(() => alert.remove(), 300);
        }, timeout);
    };


    // ==================== INITIALIZATION ====================
    function init() {
        const page = getPageFromURL();
        if (page) {
            const link = $(`.ajax-link[href*="${page}"]`);
            if (link) {
                loadPage(link.href, page, false);
                return;
            }
        }
        const first = $('.main-navigation-menu .ajax-link[href$=".php"]');
        if (first) {
            loadPage(first.href, extractPageName(first.href), true);
        }
    }

    // ==================== MAIN INIT ====================
    document.addEventListener('DOMContentLoaded', () => {
        enableSidebarHover();
        init();
    });

})();