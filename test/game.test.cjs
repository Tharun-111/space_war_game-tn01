const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const html = readFileSync('index.html', 'utf8');
const source = readFileSync('js/game.js', 'utf8');

function load(stored = new Map(), brokenStorage = false) {
    const elements = new Map();
    const queued = new Map();
    let next = 0, focused = null, time = 0;
    function target() {
        const listeners = {};
        let text = '';
        return {
            hidden: false, disabled: false,
            get textContent() { return text; },
            set textContent(value) { text = String(value); },
            addEventListener(type, handler) { (listeners[type] ??= []).push(handler); },
            emit(type, data = {}) {
                const event = { target: this, prevented: false, preventDefault() { this.prevented = true; }, ...data };
                for (const listener of listeners[type] ?? []) listener(event);
                return event;
            },
            setPointerCapture() {},
            focus() { focused = this; },
        };
    }
    for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) elements.set(id, target());
    const canvas = elements.get('game');
    const graphics = new Proxy({}, { get: (obj, key) => obj[key] ?? (() => {}) });
    Object.assign(canvas, { width: 420, height: 680, getContext: () => graphics });
    const document = Object.assign(target(), { getElementById: id => elements.get(id) });
    const window = Object.assign(target(), {
        localStorage: {
            getItem(key) { if (brokenStorage) throw Error('disabled'); return stored.get(key); },
            setItem(key, value) { if (brokenStorage) throw Error('disabled'); stored.set(key, value); },
        },
        matchMedia: () => ({ matches: true }),
    });
    const context = vm.createContext({
        window, document,
        requestAnimationFrame(fn) { queued.set(++next, fn); return next; },
        cancelAnimationFrame(id) { queued.delete(id); },
    });
    const run = script => vm.runInContext(script, context);
    run(source);
    function frame() {
        assert.equal(queued.size, 1, 'one scheduled frame');
        const [[id, fn]] = queued;
        queued.delete(id);
        time += 16;
        fn(time);
    }
    return {
        window, document, run, canvas, frame,
        element: id => elements.get(id),
        click: id => elements.get(id).emit('click'),
        key: (code, target = canvas) => document.emit('keydown', {target, code}),
        get queued() { return queued.size; },
        get focused() { return focused; },
    };
}

test('start, focused keyboard, pause and resume do not duplicate the game loop', () => {
    const g = load();
    assert.equal(g.queued, 0);
    g.click('action');
    g.click('action');
    assert.equal(g.queued, 1);
    assert.equal(g.focused, g.canvas);
    g.frame();
    const start = g.run('player.x');
    assert.equal(g.key('ArrowLeft', g.element('action')).prevented, false);
    g.frame();
    assert.equal(g.run('player.x'), start);
    assert.equal(g.key('ArrowLeft').prevented, true);
    g.frame();
    assert.ok(g.run('player.x') < start);
    g.key('Escape');
    assert.equal(g.queued, 0);
    assert.equal(g.focused, g.element('action'));
    assert.equal(g.element('action').textContent, 'Resume game');
    assert.equal(g.run('keys.left'), false);
    g.click('action');
    g.frame();
    g.window.emit('blur');
    assert.equal(g.queued, 0);
    assert.match(g.element('status').textContent, /out of focus/);
});

test('cancelled touch is released and tab hiding pauses the game', () => {
    const g = load();
    g.click('action');
    const left = g.element('left');
    left.emit('pointerdown', { button: 0, pointerId: 1 });
    assert.equal(g.run('keys.left'), true);
    left.emit('lostpointercapture', { pointerId: 1 });
    assert.equal(g.run('keys.left'), false);
    g.document.hidden = true;
    g.document.emit('visibilitychange');
    assert.equal(g.queued, 0);
    assert.match(g.element('status').textContent, /tab was hidden/);
});

test('game over, replay, and best score persist while blocked storage stays playable', () => {
    const stored = new Map();
    const g = load(stored);
    g.click('action');
    // Seed a deterministic fixture for the already-existing collision rules.
    g.run('score = 450; bullets.push({x:100,y:40,width:1,height:1,speed:0}); enemies.push({x:100,y:40,width:42,height:35,speed:0});');
    g.frame();
    assert.equal(g.element('score').textContent, '550');
    assert.equal(g.element('level').textContent, '2');
    g.run('lives = 1; enemies.push({x:player.x,y:player.y,width:42,height:35,speed:0});');
    g.frame();
    assert.equal(g.queued, 0);
    assert.match(g.element('status').textContent, /Game over. Score: 550/);
    assert.equal(g.element('action').textContent, 'Play again');
    g.key('KeyR');
    assert.equal(g.queued, 1);
    assert.equal(g.element('score').textContent, '0');
    assert.equal(g.element('lives').textContent, '3');
    assert.equal(load(stored).element('best').textContent, '550');
    const fallback = load(new Map(), true);
    fallback.click('action');
    fallback.frame();
    assert.equal(fallback.queued, 1);
});
