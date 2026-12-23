import { Fragment, jsxDEV as base } from 'react/jsx-dev-runtime'
import { translate } from './translate.js'
export { Fragment }
export const jsxDEV = (type, props, ...rest) => base(type, translate(type, props), ...rest)
