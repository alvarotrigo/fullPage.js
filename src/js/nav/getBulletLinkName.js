import * as utils from '../common/utils.js';
import { getOptions, getSectionTooltip } from "../common/options.js";

/**
* Gets the name for screen readers for a section/slide navigation bullet.
*/
export function getBulletLinkName(i, defaultName, item){
    var isSection = defaultName === 'Section';
    var anchor = isSection ? getOptions().anchors[i] : utils.getAttr(item, 'data-anchor');

    // navigation tooltips only apply to sections
    var tooltip = isSection ? getSectionTooltip(i, item) : '';

    return encodeURI(tooltip || 
        anchor || 
        defaultName + ' ' + (i+1));
}