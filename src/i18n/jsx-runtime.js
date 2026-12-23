import { Fragment, jsx as base, jsxs as baseS } from 'react/jsx-runtime'
import { translate } from './translate.js'
export { Fragment }
export const jsx = (type, props, key) => base(type, translate(type, props), key)
export const jsxs = (type, props, key) => baseS(type, translate(type, props), key)
