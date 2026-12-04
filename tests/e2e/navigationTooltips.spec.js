// @ts-check
const { test, expect } = require('@playwright/test');
const path = require('path');

// Issue #4759: navigation tooltips coming from `data-tooltip` attributes.
// The fixture page loads dist/fullpage.js: run `rollup -c` first so it reflects src/.
// Loaded through file:// so it does not depend on a local server.
const PAGE_URL = 'file://' + path.resolve(__dirname, 'fixtures/navigationTooltips.html');

const WIDE = { width: 1280, height: 800 };
const NARROW = { width: 400, height: 800 };

/**
 * Opens the fixture page with the given scenario
 * ('' | '?option' | '?none' | '?slides' | '?anchors' | '?anchorsoption').
 * @param {import('@playwright/test').Page} page
 * @param {string} query
 * @param {{width: number, height: number}} viewport
 */
async function openScenario(page, query, viewport) {
    await page.setViewportSize(viewport);
    await page.goto(PAGE_URL + query);
    await page.waitForFunction(() => window.fullpage_api !== undefined && document.querySelector('#fp-nav') !== null);
}

/**
 * Tooltip text per navigation dot. `null` when the dot has no tooltip.
 * @param {import('@playwright/test').Page} page
 */
async function getTooltips(page) {
    return await page.evaluate(() => {
        return [].map.call(document.querySelectorAll('#fp-nav li'), (li) => {
            const tooltip = li.querySelector('.fp-tooltip');
            return tooltip ? tooltip.textContent : null;
        });
    });
}

/**
 * Screen reader label per navigation dot, decoded (they get rendered with encodeURI).
 * @param {import('@playwright/test').Page} page
 * @param {string} selector
 */
async function getLabels(page, selector) {
    return await page.evaluate((sel) => {
        return [].map.call(document.querySelectorAll(sel), (el) => decodeURI(el.textContent));
    }, selector);
}

/**
 * Anchor of the href, screen reader label (decoded) and tooltip (`null` when none) per navigation dot.
 * @param {import('@playwright/test').Page} page
 */
async function getDots(page) {
    return await page.evaluate(() => {
        return [].map.call(document.querySelectorAll('#fp-nav li'), (li) => {
            const tooltip = li.querySelector('.fp-tooltip');
            return {
                anchor: decodeURI(li.querySelector('a').getAttribute('href').replace('#', '')),
                label: decodeURI(li.querySelector('.fp-sr-only').textContent),
                tooltip: tooltip ? tooltip.textContent : null
            };
        });
    });
}

/**
 * Dots without tooltip must be labelled with the anchor of their own href.
 * @param {import('@playwright/test').Page} page
 * @param {string[]} anchors expected anchor per dot
 * @param {string[]} labels expected screen reader label per dot
 */
async function expectLabelsToFollowAnchors(page, anchors, labels) {
    const dots = await getDots(page);

    expect(dots.map((dot) => dot.anchor)).toEqual(anchors);
    expect(dots.map((dot) => dot.label)).toEqual(labels);

    dots.filter((dot) => dot.tooltip === null).forEach((dot) => {
        expect(dot.label).toBe(dot.anchor);
    });
}

const SECTION_LABELS = '#fp-nav li .fp-sr-only';
const SLIDE_LABELS = '.fp-slidesNav li .fp-sr-only';

/**
 * Resizes the viewport and waits for fullPage.js to rebuild the navigation.
 * @param {import('@playwright/test').Page} page
 * @param {{width: number, height: number}} viewport
 * @param {number} numDots
 */
async function resizeTo(page, viewport, numDots) {
    await page.setViewportSize(viewport);
    await page.waitForFunction((n) => document.querySelectorAll('#fp-nav li').length === n, numDots);
}

test.describe('Navigation tooltips (#4759)', () => {

    test.describe('from data-tooltip attributes', () => {

        test('each dot shows the tooltip of its own section', async ({ page }) => {
            await openScenario(page, '', WIDE);

            expect(await getTooltips(page)).toEqual(['Intro', null, 'Team', 'Pricing']);
            expect(await getLabels(page, SECTION_LABELS)).toEqual(['Intro', 'Section 2', 'Team', 'Pricing']);
        });

        test('sections hidden on load do not shift the tooltips', async ({ page }) => {
            await openScenario(page, '', NARROW);

            expect(await getTooltips(page)).toEqual(['Intro', null, 'Pricing']);
            expect(await getLabels(page, SECTION_LABELS)).toEqual(['Intro', 'Section 2', 'Pricing']);
        });

        test('tooltips follow the sections when they get hidden or shown on resize', async ({ page }) => {
            await openScenario(page, '', WIDE);

            await resizeTo(page, NARROW, 3);
            expect(await getTooltips(page)).toEqual(['Intro', null, 'Pricing']);
            expect(await getLabels(page, SECTION_LABELS)).toEqual(['Intro', 'Section 2', 'Pricing']);

            await resizeTo(page, WIDE, 4);
            expect(await getTooltips(page)).toEqual(['Intro', null, 'Team', 'Pricing']);
            expect(await getLabels(page, SECTION_LABELS)).toEqual(['Intro', 'Section 2', 'Team', 'Pricing']);
        });
    });

    test.describe('from the navigationTooltips option', () => {

        test('the option is indexed by visible dot and wins over data-tooltip', async ({ page }) => {
            await openScenario(page, '?option', WIDE);

            expect(await getTooltips(page)).toEqual(['A', 'B', 'C', 'D']);
            expect(await getLabels(page, SECTION_LABELS)).toEqual(['A', 'B', 'C', 'D']);

            await resizeTo(page, NARROW, 3);
            expect(await getTooltips(page)).toEqual(['A', 'B', 'C']);
            expect(await getLabels(page, SECTION_LABELS)).toEqual(['A', 'B', 'C']);
        });
    });

    test('no tooltips at all creates no tooltip elements', async ({ page }) => {
        await openScenario(page, '?none', WIDE);

        await expect(page.locator('.fp-tooltip')).toHaveCount(0);
        expect(await getLabels(page, SECTION_LABELS)).toEqual(['Section 1', 'Section 2', 'Section 3', 'Section 4']);

        await resizeTo(page, NARROW, 3);
        await expect(page.locator('.fp-tooltip')).toHaveCount(0);
    });

    // `anchors` has an entry per section, hidden ones included, while the dots are only the visible ones.
    [
        { name: 'data-anchor attributes', query: '?anchors' },
        { name: 'the anchors option', query: '?anchorsoption' }
    ].forEach(({ name, query }) => {

        test.describe('labels of dots without tooltip, with anchors from ' + name, () => {

            test('each dot is labelled with the anchor of its own section', async ({ page }) => {
                await openScenario(page, query, WIDE);

                await expectLabelsToFollowAnchors(page, ['a', 'b', 'c', 'd'], ['Intro', 'b', 'c', 'Pricing']);
            });

            test('sections hidden on load do not shift the labels', async ({ page }) => {
                await openScenario(page, query, NARROW);

                await expectLabelsToFollowAnchors(page, ['a', 'c', 'd'], ['Intro', 'c', 'Pricing']);
            });

            test('labels follow the sections when they get hidden or shown on resize', async ({ page }) => {
                await openScenario(page, query, WIDE);

                await resizeTo(page, NARROW, 3);
                await expectLabelsToFollowAnchors(page, ['a', 'c', 'd'], ['Intro', 'c', 'Pricing']);

                await resizeTo(page, WIDE, 4);
                await expectLabelsToFollowAnchors(page, ['a', 'b', 'c', 'd'], ['Intro', 'b', 'c', 'Pricing']);
            });
        });
    });

    test('slides navigation labels do not pick up the section tooltips', async ({ page }) => {
        await openScenario(page, '?slides', WIDE);

        expect(await getLabels(page, SLIDE_LABELS)).toEqual(['Slide 1', 'second', 'Slide 3']);
        expect(await getTooltips(page)).toEqual(['Intro', null, 'Team', 'Pricing']);
    });
});
