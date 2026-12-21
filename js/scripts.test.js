jest.dontMock('fs');
const $ = require('jquery');
const html = require('fs').readFileSync('./index.html').toString();
const {InitScripts} = require('./scripts.js');
const {GradientGenerator} = require('./gradient-generator.js');
const { JSDOM } = require('jsdom');
const jsdom = new JSDOM();
const { window } = jsdom;

function copyProps(src, target) {
    const props = Object.getOwnPropertyNames(src)
        .filter(prop => typeof target[prop] === 'undefined')
        .reduce((result, prop) => ({
            ...result,
            [prop]: Object.getOwnPropertyDescriptor(src, prop),
        }), {});
    Object.defineProperties(target, props);
}

global.window = window;
global.document = window.document;
global.navigator = {
    userAgent: 'node.js',
};

//global.paper = paper.setup();
global.project = {
    activeLayer: {
        removeChildren: () => {}
    }
};
global.view = {
    center: {
        x: {},
        y: {}
    }
};

copyProps(window, global);

describe('InitScripts Class ', () => {

    beforeEach(() => {
        document.documentElement.innerHTML = html;
    });

    it('should identify class as object', () => {
        const Gradient = new GradientGenerator();
        const InitScript = new InitScripts(Gradient);
        expect(typeof InitScript).toBe('object');
    });

    describe('checks static toggleElementsClassNames method', () => {

        it('should add className "active" to HTML elements', () => {
            expect($('.outer , .inner , .mood-actions').hasClass('active')).toBe(true);
            InitScripts.toggleElementsClassNames();
            expect($('.outer , .inner , .heart').hasClass('active')).toBe(false);
        });

    });

    describe('checks static pickRandomRole method', () => {

        it('should return one role from the list of roles', () => {
            const InitScript = new InitScripts({});
            let roles = InitScript.roles;
            let role = InitScripts.pickRandomRole(roles);
            expect(roles.includes(role)).toBe(true);
        });

    });

    describe('checks "startInitialTransition" method', () => {

        it('should call "startTransition" on Gradient', () => {
            const Gradient = new GradientGenerator();
            const InitScript = new InitScripts(Gradient);
            let fn = jest.spyOn(Gradient, 'startTransition');
            InitScript.startInitialTransition(true);
            expect(fn).toHaveBeenCalled();
        });

    });

    describe('checks changRoleText method', () => {

        const Gradient = new GradientGenerator();
        const InitScript = new InitScripts(Gradient);

        it('should add a role text to a roleElement that exists in an array', () => {
            const roles = InitScript.roles;
            InitScript.changRoleText();
            const role = $('.role').text().slice(0, -1);
            expect(roles.includes(role)).toBe(true);
        });

        it('should add a dot at the end of the added string', () => {
            InitScript.changRoleText();
            let text = $('.role').text().toString();
            const last = text.charAt(text.length - 1);
            expect(last).toBe('.');
        });

        it('should clear html element "data-text" attribute', () => {
            InitScript.changRoleText();
            let element = $('.role');
            expect(element.attr('data-text')).toBe(' ');
        });

        jest.useFakeTimers();
        it('should clear clearInterval', () => {
            InitScript.changRoleText();
            expect(setInterval.mock.calls.length > 0).toBe(true);
        });

    });

    describe('checks addEventsToHeartButton method', () => {

        const Gradient = new GradientGenerator();
        const InitScript = new InitScripts(Gradient);

        jest.useFakeTimers();

        it('should call "toggleElementsClassNames" after click on html heart element', () => {
            InitScript.addEventsToHeartButton();
            let fn = jest.spyOn(InitScripts, 'toggleElementsClassNames');
            $('.heart').click();
            expect(fn).toHaveBeenCalledTimes(1)
        });

        it('should execute "startTransition" after delay', () => {
            InitScript.addEventsToHeartButton();
            let fn = jest.spyOn(Gradient, 'startTransition');
            $('.heart').click();
            expect(setTimeout).toHaveBeenCalled();
            jest.runOnlyPendingTimers();
            expect(fn).toHaveBeenCalled()
        });

        it('should execute "startTransition" after delay', () => {
            InitScript.addEventsToHeartButton();
            $('.heart').click();
            expect(setTimeout).toHaveBeenCalled();
            jest.runOnlyPendingTimers();
            expect($('.inner').hasClass('active')).toBe(true);
        });
    });

    describe('checks "addBrowserSupportClasses" method', () => {

        const Gradient = new GradientGenerator();
        const InitScript = new InitScripts(Gradient);

        it('should add cssClassName "css-grid" to html', () => {

            global['CSS'] = {
                supports: (a,b) => a === 'display' && b === 'grid'
            };

            InitScript.addBrowserSupportClasses();
            expect($('html').hasClass('css-grid')).toBe(true);
        });

        it('should add cssClassName "css-variables" to html', () => {

            global['CSS'] = {
                supports: (a,b) => a === '--fake-var' && b === 0
            };

            InitScript.addBrowserSupportClasses();
            expect($('html').hasClass('css-variables')).toBe(true);
        });

    });

    describe('checks static "getRelevantCoordinates" method', () => {

        it('should return dataset relevant to "behance" className',() => {
            const getData = InitScripts.getRelevantCoordinates('behance');
            expect(getData.name).toEqual('behance');
        });

        it('should return dataset relevant to "email" className',() => {
            const getData = InitScripts.getRelevantCoordinates('email');
            expect(getData.name).toEqual('email');
        });

        it('should return dataset relevant to "github" className',() => {
            const getData = InitScripts.getRelevantCoordinates('github');
            expect(getData.name).toEqual('github');
        });

        it('should return dataset relevant to "heart" className',() => {
            const getData = InitScripts.getRelevantCoordinates('heart');
            expect(getData.name).toEqual('heart');
        })

    });

    describe('checks eventForMouseLeave method', () => {

        const Gradient = new GradientGenerator();
        const InitScript = new InitScripts(Gradient);

        it('should set string to Tap', () => {
            InitScript.isTouchDevice = true;
            InitScript.eventForMouseLeave();
            expect($('#tooltip-text')[0].innerText.split(' ')[0]).toBe('Tap');
        });

        it('should set string to Click', () => {
            InitScript.isTouchDevice = false;
            InitScript.eventForMouseLeave();
            expect($('#tooltip-text')[0].innerText.split(' ')[0]).toBe('Click');
        });

    });

    describe('checks static applyNavHoverForClassName method', () => {

        it('should set github tooltip and panel paths', () => {
            InitScripts.applyNavHoverForClassName('github');
            expect(document.getElementById('tooltip-text').textContent.trim()).toBe(
                'Follow me on Github !'
            );
            expect(document.getElementsByClassName('line-up')[0].getAttribute('d')).toContain('83.5');
        });

        it('should set email tooltip', () => {
            InitScripts.applyNavHoverForClassName('email');
            expect(document.getElementById('tooltip-text').textContent.trim()).toBe('Email me !');
        });
    });

    describe('checks toggleTooltipClassNamesOnHover method', () => {

        it('should register mouseleave on navigation', () => {
            const Gradient = new GradientGenerator();
            const InitScript = new InitScripts(Gradient);
            const nav = document.querySelector('.navigation');
            const spy = jest.spyOn(nav, 'addEventListener');
            InitScript.toggleTooltipClassNamesOnHover();
            expect(spy).toHaveBeenCalledWith('mouseleave', expect.any(Function));
            spy.mockRestore();
        });

        it('should register mouseenter handlers that call applyNavHoverForClassName', () => {
            const Gradient = new GradientGenerator();
            const InitScript = new InitScripts(Gradient);
            const applySpy = jest.spyOn(InitScripts, 'applyNavHoverForClassName');
            const addSpy = jest.spyOn(HTMLElement.prototype, 'addEventListener');
            InitScript.toggleTooltipClassNamesOnHover();
            const mouseenterListeners = addSpy.mock.calls.filter((call) => call[0] === 'mouseenter');
            expect(mouseenterListeners.length).toBe(3);
            mouseenterListeners.forEach(([, handler]) => handler());
            expect(applySpy).toHaveBeenCalledTimes(3);
            addSpy.mockRestore();
            applySpy.mockRestore();
        });

        it('should reset tooltip on navigation mouseleave', () => {
            const Gradient = new GradientGenerator();
            const InitScript = new InitScripts(Gradient);
            InitScript.toggleTooltipClassNamesOnHover();
            const nav = document.querySelector('.navigation');
            const win = nav.ownerDocument.defaultView;
            nav.dispatchEvent(new win.MouseEvent('mouseleave', { bubbles: false, cancelable: true }));
            expect(document.getElementById('tooltip-text').textContent.trim()).toMatch(
                /^Click to change the mood !$/
            );
        });
    });

    describe('checks modifyTooltipOnClick method', () => {

        it('should not change tooltip when heart was not clicked yet', () => {
            const Gradient = new GradientGenerator();
            const InitScript = new InitScripts(Gradient);
            InitScript.isAlreadyClicked = false;
            const before = document.getElementById('tooltip-text').innerText;
            InitScript.modifyTooltipOnClick();
            expect(document.getElementById('tooltip-text').innerText).toBe(before);
        });

        it('should switch tooltip to email once heart was clicked', () => {
            const InitScript = new InitScripts(new GradientGenerator());
            InitScript.isAlreadyClicked = true;
            InitScript.modifyTooltipOnClick();
            expect(document.getElementById('tooltip-text').innerText).toBe('Email me !');
            expect(document.getElementsByClassName('line-up')[0].getAttribute('d')).toBe(
                InitScripts.getRelevantCoordinates('email').lineUp
            );
        });
    });

    describe('checks addBrowserSupportClasses for touch and Safari', () => {

        const setUserAgent = (userAgent) => {
            Object.defineProperty(navigator, 'userAgent', { value: userAgent, configurable: true });
        };

        beforeEach(() => {
            global['CSS'] = { supports: () => false };
            document.documentElement.classList.remove('css-variables', 'touch-device');
        });

        afterEach(() => {
            delete navigator.userAgent;
        });

        it('should add cssClassName "touch-device" on touch devices', () => {
            const InitScript = new InitScripts(new GradientGenerator());
            InitScript.isTouchDevice = true;
            InitScript.addBrowserSupportClasses();
            expect($('html').hasClass('touch-device')).toBe(true);
        });

        it('should treat Safari as supporting css variables', () => {
            setUserAgent('Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15');
            const Gradient = new GradientGenerator();
            const InitScript = new InitScripts(Gradient);
            InitScript.addBrowserSupportClasses();
            expect($('html').hasClass('css-variables')).toBe(true);
            expect(Gradient.supportsCssVars).toBe(true);
        });

        it('should not treat Chrome as Safari', () => {
            setUserAgent('Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36');
            const Gradient = new GradientGenerator();
            const InitScript = new InitScripts(Gradient);
            InitScript.addBrowserSupportClasses();
            expect(Gradient.supportsCssVars).toBe(false);
        });
    });

    describe('checks static navigateUsingAnchor method', () => {

        const anchorWith = (attrs) => ({ getAttribute: (name) => attrs[name] || null });

        afterEach(() => {
            jest.restoreAllMocks();
        });

        // the window scripts.js sees, not the standalone JSDOM window declared at the top of this file
        const pageWindow = global.window;

        it('should do nothing for an anchor without href', () => {
            const open = jest.spyOn(pageWindow, 'open').mockImplementation(() => {});
            InitScripts.navigateUsingAnchor(anchorWith({ target: '_blank' }));
            expect(open).not.toHaveBeenCalled();
        });

        it('should open "_blank" links in a new tab without opener', () => {
            const open = jest.spyOn(pageWindow, 'open').mockImplementation(() => {});
            InitScripts.navigateUsingAnchor(anchorWith({ href: 'https://github.com/lukasz81', target: '_blank' }));
            expect(open).toHaveBeenCalledWith('https://github.com/lukasz81', '_blank', 'noopener,noreferrer');
        });

        it('should navigate in the same tab for other links', () => {
            const open = jest.spyOn(pageWindow, 'open').mockImplementation(() => {});
            const assign = jest.spyOn(pageWindow.location, 'assign').mockImplementation(() => {});
            InitScripts.navigateUsingAnchor(anchorWith({ href: 'mailto:hello@szczepan.me' }));
            expect(assign).toHaveBeenCalledWith('mailto:hello@szczepan.me');
            expect(open).not.toHaveBeenCalled();
        });
    });

    describe('checks bindMobileNavLinkBehavior method', () => {

        let InitScript;
        let navigated;
        const tooltipText = () => document.getElementById('tooltip-text').textContent.trim();
        const link = (name) => document.querySelector(`nav.navigation figure.${name}`).parentElement;

        // returns whether the site's handler blocked the browser's default navigation
        const tap = (element) => {
            const win = element.ownerDocument.defaultView;
            const event = new win.MouseEvent('click', { bubbles: true, cancelable: true });
            let preventedBySite = false;
            const stopNavigation = (e) => {
                preventedBySite = e.defaultPrevented;
                e.preventDefault();
            };
            element.ownerDocument.addEventListener('click', stopNavigation);
            element.dispatchEvent(event);
            element.ownerDocument.removeEventListener('click', stopNavigation);
            return preventedBySite;
        };

        const touchStart = (element) => {
            const win = element.ownerDocument.defaultView;
            element.dispatchEvent(new win.Event('touchstart', { bubbles: true }));
        };

        beforeEach(() => {
            navigated = jest.spyOn(InitScripts, 'navigateUsingAnchor').mockImplementation(() => {});
            InitScript = new InitScripts(new GradientGenerator());
            InitScript.isTouchDevice = true;
            InitScript.bindMobileNavLinkBehavior();
        });

        afterEach(() => {
            jest.restoreAllMocks();
        });

        it('should show the tooltip instead of navigating on first tap', () => {
            expect(tap(link('github'))).toBe(true);
            expect(tooltipText()).toBe('Follow me on Github !');
            expect(InitScript._mobileNavPendingAnchor).toBe(link('github'));
        });

        it('should let the second tap on the same link navigate', () => {
            tap(link('github'));
            expect(tap(link('github'))).toBe(false);
            expect(InitScript._mobileNavPendingAnchor).toBe(null);
        });

        it('should switch the pending link when tapping a different one', () => {
            tap(link('github'));
            expect(tap(link('behance'))).toBe(true);
            expect(tooltipText()).toBe('Follow me on Behance !');
            expect(InitScript._mobileNavPendingAnchor).toBe(link('behance'));
        });

        it('should navigate to the pending link when the tooltip is tapped', () => {
            tap(link('email'));
            expect(tap(document.getElementById('tooltip-text'))).toBe(true);
            expect(navigated).toHaveBeenCalledWith(link('email'));
            expect(InitScript._mobileNavPendingAnchor).toBe(null);
        });

        it('should ignore tooltip taps when no link is pending', () => {
            expect(tap(document.getElementById('tooltip-text'))).toBe(false);
            expect(navigated).not.toHaveBeenCalled();
        });

        it('should reset the tooltip when touching outside the navigation', () => {
            tap(link('github'));
            touchStart(document.querySelector('.hello'));
            expect(InitScript._mobileNavPendingAnchor).toBe(null);
            expect(document.getElementById('tooltip-text').innerText).toBe('Tap to change the mood !');
        });

        it('should keep the pending link when touching inside the navigation or tooltip', () => {
            tap(link('github'));
            touchStart(link('behance'));
            touchStart(document.getElementById('tooltip-text'));
            expect(InitScript._mobileNavPendingAnchor).toBe(link('github'));
        });

        it('should be bound by toggleTooltipClassNamesOnHover on touch devices', () => {
            const bind = jest.spyOn(InitScript, 'bindMobileNavLinkBehavior').mockImplementation(() => {});
            InitScript.toggleTooltipClassNamesOnHover();
            expect(bind).toHaveBeenCalled();
        });

        it('should bail out when there is no tooltip container', () => {
            document.querySelector('.tooltip-container').remove();
            const Fresh = new InitScripts(new GradientGenerator());
            Fresh._mobileNavPendingAnchor = 'untouched';
            Fresh.bindMobileNavLinkBehavior();
            expect(Fresh._mobileNavPendingAnchor).toBe('untouched');
        });
    });

});