import { lang, toggleLang } from '../i18n/index.js'
import { Icon } from './icons.jsx'

export const LangButton = ({ className = '' }) => <button type="button" className={`lang ${className}`} onClick={toggleLang} lang={lang === 'en' ? 'bn' : 'en'}><Icon name="globe" size={16} /><span data-raw>{lang === 'en' ? 'বাংলা' : 'English'}</span></button>
