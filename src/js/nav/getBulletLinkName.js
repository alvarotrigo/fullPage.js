import { getSectionTooltip } from "../common/options.js";

/**
* Gets the name for screen readers for a section/slide navigation bullet.
* `anchor` is the one used for the href of the bullet, if any.
*/
export function getBulletLinkName(i, defaultName, item, anchor){
    // navigation tooltips only apply to sections
    var tooltip = defaultName === 'Section' ? getSectionTooltip(i, item) : '';

    return encodeURI(tooltip || 
        anchor || 
        defaultName + ' ' + (i+1));
}