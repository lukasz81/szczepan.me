// paper-core detects jsdom as node and requires its node extension, which only ships with the npm package
jest.mock('../paper-js/node/extend.js', () => () => {}, { virtual: true });
const paper = require('../paper-js/paper-core.min.js');

const STOP_ONE = 'rgb(10 , 20 , 30)';
const STOP_TWO = 'rgb(200 , 150 , 100)';

function setupView(width = 800, height = 600) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    document.body.appendChild(canvas);
    paper.setup(canvas);
}

function runFrames(count) {
    for (let i = 0; i < count; i++) {
        // alternating by PI cancels out the per-segment sine wobble
        view.onFrame({ time: i % 2 ? Math.PI : 0 });
    }
}

describe('canvas-gradient', () => {
    let applyGradientToCanvas;
    let addCharToString;

    beforeAll(() => {
        jest.useFakeTimers();
        paper.install(window);
    });

    beforeEach(() => {
        jest.resetModules();
        ({ applyGradientToCanvas, addCharToString } = require('./canvas-gradient.js'));
        document.body.innerHTML = '';
        setupView();
    });

    afterEach(() => {
        jest.restoreAllMocks();
        delete navigator.userAgentData;
    });

    describe('addCharToString', () => {

        it('should add full opacity to an rgb string', () => {
            expect(addCharToString(STOP_ONE)).toBe('rgb(10 , 20 , 30 , 1)');
        });

    });

    describe('applyGradientToCanvas', () => {

        it('should draw a single closed blob centred in the view', () => {
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            const children = project.activeLayer.children;
            expect(children.length).toBe(1);
            expect(children[0]).toBeInstanceOf(Path);
            expect(children[0].closed).toBe(true);
            expect(children[0].position.x).toBeCloseTo(view.center.x);
            expect(children[0].position.y).toBeCloseTo(view.center.y);
        });

        it('should build the blob from 3 to 14 points', () => {
            jest.spyOn(Math, 'random').mockReturnValue(0);
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            expect(project.activeLayer.children[0].segments.length).toBe(3);

            setupView();
            Math.random.mockReturnValue(0.9999);
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            expect(project.activeLayer.children[0].segments.length).toBe(14);
        });

        it('should use a 250px radius on wide screens', () => {
            jest.spyOn(Math, 'random').mockReturnValue(0.9999);
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            project.activeLayer.children[0].segments.forEach(segment => {
                expect(segment.point.getDistance(view.center)).toBeCloseTo(250, 0);
            });
        });

        it('should shrink the radius to "width - 150" on screens up to 375px', () => {
            setupView(375, 667);
            jest.spyOn(Math, 'random').mockReturnValue(0.9999);
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            project.activeLayer.children[0].segments.forEach(segment => {
                expect(segment.point.getDistance(view.center)).toBeCloseTo(225, 0);
            });
        });

        it('should style the blob with a stroke, shadow and diagonal gradient', () => {
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            const blob = project.activeLayer.children[0];
            expect(blob.strokeColor.equals(new Color(10 / 255, 20 / 255, 30 / 255))).toBe(true);
            expect(blob.strokeWidth).toBe(1);
            expect(blob.shadowBlur).toBe(100);
            expect(blob.shadowColor.alpha).toBe(0.5);

            const fill = blob.fillColor;
            expect(fill.type).toBe('gradient');
            expect(fill.gradient.stops.length).toBe(2);
            expect(fill.origin.equals(blob.bounds.topRight)).toBe(true);
            expect(fill.destination.equals(blob.bounds.bottomLeft)).toBe(true);
        });

        it('should keep a single blob and recolour it during a transition', () => {
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            const blob = project.activeLayer.children[0];
            for (let i = 0; i < 50; i++) {
                applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            }
            applyGradientToCanvas(STOP_TWO, STOP_ONE, false);
            expect(project.activeLayer.children.length).toBe(1);
            expect(project.activeLayer.children[0]).toBe(blob);
            expect(blob.strokeColor.equals(new Color(200 / 255, 150 / 255, 100 / 255))).toBe(true);
        });

        it('should listen to device orientation only once', () => {
            const addListener = jest.spyOn(window, 'addEventListener');
            for (let i = 0; i < 10; i++) {
                applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            }
            const orientationListeners = addListener.mock.calls.filter(([type]) => type === 'deviceorientation');
            expect(orientationListeners.length).toBe(1);
        });

        it('should draw a new blob shape for the next transition', () => {
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            applyGradientToCanvas(STOP_ONE, STOP_TWO, true);
            const previous = project.activeLayer.children[0];
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            expect(project.activeLayer.children.length).toBe(1);
            expect(project.activeLayer.children[0]).not.toBe(previous);
        });

        it('should start from a fresh blob after the last frame of a transition', () => {
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            applyGradientToCanvas(STOP_ONE, STOP_TWO, true);
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            expect(project.activeLayer.children.length).toBe(1);
        });

    });

    describe('animation', () => {

        it('should stay centred while the mouse is in the middle', () => {
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            runFrames(100);
            const blob = project.activeLayer.children[0];
            expect(blob.position.x).toBeCloseTo(400, -1);
            expect(blob.position.y).toBeCloseTo(300, -1);
        });

        it('should drift away from the mouse by up to 10% of the half size', () => {
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            view.onMouseMove({ point: new Point(0, 0) });
            runFrames(600);
            const blob = project.activeLayer.children[0];
            expect(blob.position.x).toBeCloseTo(440, -1);
            expect(blob.position.y).toBeCloseTo(330, -1);
        });

        it('should rotate clockwise when the mouse is on the left half', () => {
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            const rotate = jest.spyOn(project.activeLayer.children[0], 'rotate');
            view.onMouseMove({ point: new Point(100, 300) });
            runFrames(1);
            expect(rotate).toHaveBeenCalledWith(0.03);
        });

        it('should rotate anticlockwise when the mouse is on the right half', () => {
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            const rotate = jest.spyOn(project.activeLayer.children[0], 'rotate');
            view.onMouseMove({ point: new Point(700, 300) });
            runFrames(1);
            expect(rotate).toHaveBeenCalledWith(-0.03);
        });

        it('should follow device orientation instead of the mouse on mobile', () => {
            Object.defineProperty(navigator, 'userAgentData', {
                value: { mobile: true },
                configurable: true
            });
            applyGradientToCanvas(STOP_ONE, STOP_TWO, false);
            const rotate = jest.spyOn(project.activeLayer.children[0], 'rotate');
            const orientation = Object.assign(new window.Event('deviceorientation'), {
                alpha: 90,
                beta: 90,
                gamma: 0
            });
            window.dispatchEvent(orientation);
            view.onMouseMove({ point: new Point(100, 300) });
            runFrames(1);
            expect(rotate).not.toHaveBeenCalledWith(0.03);
        });

    });

});
