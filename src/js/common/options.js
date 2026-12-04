import * as utils from './utils.js';
import { defaultOptions } from '../optionsDefault.js';

let container = null;
let g_initialAnchorsInDom = false;
let originals = utils.deepExtend({}, defaultOptions); //deep copy
var g_options = null;

export function getInitialAnchorsInDom(){
    return g_initialAnchorsInDom;
}

export function setContainer(value){
    container = value;
}

export function getContainer(value){
    return container;
}

export function getOptions(){
    return g_options || defaultOptions;
}

export function setOptions(options){
    g_options = utils.deepExtend({}, defaultOptions, options);
    originals = Object.assign({}, g_options);
}

export function getOriginals(){
    return originals;
}

export function setOption(name, value){
    defaultOptions[name] = value;
}

/*
* Sets the state for a variable with multiple states (original, and temporal)
* Some variables such as `autoScrolling` or `recordHistory` might change automatically its state when using `responsive` or `autoScrolling:false`.
* This function is used to keep track of both states, the original and the temporal one.
* If type is not 'internal', then we assume the user is globally changing the variable.
*/
export function setVariableState(variable, value, type){
    g_options[variable] = value;
    if(type !== 'internal'){
        originals[variable] = value;
    }
}

/**
* Setting options from DOM elements if they are not provided.
*/
export function setOptionsFromDOM(){

    //no anchors option? Checking for them in the DOM attributes
    if(!getOptions().anchors.length){
        var anchorsAttribute = '[data-anchor]';
        var anchors = utils.$(getOptions().sectionSelector.split(',').join(anchorsAttribute + ',') + anchorsAttribute, container);
        if(anchors.length && anchors.length === utils.$(getOptions().sectionSelector, container).length){
            g_initialAnchorsInDom = true;
            anchors.forEach(function(item){
                getOptions().anchors.push(utils.getAttr(item, 'data-anchor').toString());
            });
        }
    }

    // data-tooltip is read per section in getSectionTooltip (#4759), not stored in navigationTooltips
}

/**
* Gets the navigation tooltip for the section with the given index (among the visible sections).
* When the `navigationTooltips` option is not provided, the tooltip is read from the
* `data-tooltip` attribute of the section element itself, so hidden sections or sections
* without the attribute can not shift the tooltips of the others.
*/
export function getSectionTooltip(index, item){
    // `originals` is the options merged with the defaults: an omitted option is an empty array
    if(!getOriginals().navigationTooltips.length){
        var tooltip = item ? utils.getAttr(item, 'data-tooltip') : null;
        return tooltip != null ? tooltip.toString() : '';
    }

    return getOptions().navigationTooltips[index];
}
